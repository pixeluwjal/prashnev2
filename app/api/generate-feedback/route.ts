// app/api/generate-feedback/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

interface GenerateFeedbackRequest {
  feedbackId: string;
  candidateName: string;
  jobRole: string;
  vapiCallId: string;
  videoRecordingUrl?: string;
  hrId: string;
  candidateId: string;
  interviewId: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateFeedbackRequest = await request.json();
    const {
      feedbackId,
      candidateName,
      jobRole,
      vapiCallId,
      hrId,
      candidateId,
      interviewId
    } = body;

    console.log('Starting AI feedback generation for:', feedbackId);

    // Step 1: Get transcript from VAPI
    const transcript = await getVapiTranscript(vapiCallId);
    
    if (!transcript) {
      throw new Error('No transcript found for this interview');
    }

    console.log('Retrieved transcript:', typeof transcript === 'string' ? 
      `String length: ${transcript.length}` : 
      `Array length: ${transcript.length}`
    );

    // Step 2: Generate AI feedback using Gemini
    const aiFeedback = await generateAIFeedback(candidateName, jobRole, transcript);

    // Step 3: Update the feedback document in Firebase
    const feedbackRef = doc(db, 'feedback', feedbackId);
    await updateDoc(feedbackRef, {
      aiFeedback: {
        ...aiFeedback,
        generatedAt: new Date()
      },
      hasAIFeedback: true,
      updatedAt: new Date()
    });

    console.log('AI feedback generated and stored successfully');

    return NextResponse.json({ 
      success: true, 
      feedback: aiFeedback
    });

  } catch (error) {
    console.error('Error generating AI feedback:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error occurred' 
      },
      { status: 500 }
    );
  }
}

async function getVapiTranscript(callId: string): Promise<any> {
  try {
    const response = await fetch(`https://api.vapi.ai/call/${callId}`, {
      headers: {
        'Authorization': `Bearer ${process.env.VAPI_API_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`VAPI API error: ${response.statusText}`);
    }

    const callData = await response.json();
    
    console.log('VAPI Call Data Structure:', {
      hasTranscript: !!callData.transcript,
      hasMessages: !!callData.messages,
      transcriptType: typeof callData.transcript,
      messagesType: Array.isArray(callData.messages) ? 'array' : typeof callData.messages
    });

    // Handle different transcript formats from VAPI
    let transcript = callData.transcript || callData.messages || '';
    
    // If transcript is an array of messages, format it properly
    if (Array.isArray(transcript)) {
      return transcript.map((msg: any) => ({
        role: msg.role || 'unknown',
        content: msg.content || msg.message || '',
        timestamp: msg.timestamp || ''
      }));
    }
    
    // If transcript is a string, return it as is
    if (typeof transcript === 'string') {
      return transcript;
    }
    
    // If transcript is an object, try to extract meaningful content
    if (typeof transcript === 'object') {
      return JSON.stringify(transcript);
    }
    
    return 'No transcript content available';

  } catch (error) {
    console.error('Error fetching VAPI transcript:', error);
    throw new Error('Failed to retrieve interview transcript');
  }
}

async function generateAIFeedback(candidateName: string, jobRole: string, transcript: any): Promise<any> {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    // Format transcript based on its type
    let formattedTranscript = '';
    
    if (Array.isArray(transcript)) {
      formattedTranscript = transcript.map((msg: any) => 
        `${msg.role === 'assistant' ? 'Interviewer' : 'Candidate'}: ${msg.content || msg.message || ''}`
      ).join('\n');
    } else if (typeof transcript === 'string') {
      formattedTranscript = transcript;
    } else {
      formattedTranscript = JSON.stringify(transcript);
    }

    console.log('Formatted transcript length:', formattedTranscript.length);

    const prompt = `
You are an expert AI interview analyst. Analyze the following interview transcript and generate comprehensive feedback for the candidate "${candidateName}" who applied for the "${jobRole}" position.

INTERVIEW TRANSCRIPT:
${formattedTranscript}

Please provide detailed, objective feedback in the following JSON format:

{
  "overallScore": 85,
  "technicalSkills": {
    "score": 80,
    "feedback": "Detailed analysis of technical knowledge, relevant skills, depth of understanding, and ability to apply technical concepts..."
  },
  "communication": {
    "score": 85,
    "feedback": "Analysis of communication clarity, articulation, listening skills, confidence, and ability to express complex ideas..."
  },
  "problemSolving": {
    "score": 82,
    "feedback": "Assessment of problem-solving approach, logical thinking, creativity, analytical skills, and solution quality..."
  },
  "culturalFit": {
    "score": 78,
    "feedback": "Evaluation of team alignment, values, adaptability, collaboration potential, and organizational fit..."
  },
  "strengths": ["Specific strength 1 with examples", "Specific strength 2 with examples", "Specific strength 3 with examples"],
  "areasForImprovement": ["Specific area 1 with suggestions", "Specific area 2 with suggestions", "Specific area 3 with suggestions"],
  "summary": "Comprehensive overall summary highlighting key observations, performance highlights, and general impression...",
  "recommendations": ["Actionable recommendation 1", "Actionable recommendation 2", "Actionable recommendation 3"]
}

Scoring Guidelines (0-100 scale):
- 90-100: Exceptional - Significantly exceeds expectations
- 80-89: Very Good - Exceeds expectations in most areas
- 70-79: Good - Meets expectations with some strengths
- 60-69: Average - Meets basic requirements
- Below 60: Needs Improvement - Below expectations

Important:
- Be specific and reference actual content from the transcript
- Provide actionable feedback that the candidate can use for improvement
- Focus on job-relevant skills and competencies
- Maintain professional and constructive tone
- Highlight both strengths and development areas
- Consider the role requirements in your assessment

Return only valid JSON without any additional text.
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    console.log('Raw AI Response:', text);

    // Clean and parse the JSON response
    const cleanedText = text.replace(/```json\n?|\n?```/g, '').trim();
    
    try {
      const feedback = JSON.parse(cleanedText);
      
      // Validate required fields
      if (!feedback.overallScore || !feedback.technicalSkills || !feedback.communication) {
        throw new Error('Incomplete feedback generated by AI');
      }

      return feedback;
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
      console.log('Cleaned text that failed to parse:', cleanedText);
      throw new Error('Invalid JSON response from AI');
    }

  } catch (error) {
    console.error('Error generating AI feedback:', error);
    
    // Return fallback feedback structure
    return {
      overallScore: 0,
      technicalSkills: {
        score: 0,
        feedback: 'Unable to generate technical assessment due to analysis limitations.'
      },
      communication: {
        score: 0,
        feedback: 'Unable to generate communication assessment due to analysis limitations.'
      },
      problemSolving: {
        score: 0,
        feedback: 'Unable to generate problem-solving assessment due to analysis limitations.'
      },
      culturalFit: {
        score: 0,
        feedback: 'Unable to generate cultural fit assessment due to analysis limitations.'
      },
      strengths: ['Analysis could not be completed'],
      areasForImprovement: ['Please review the interview manually'],
      summary: 'AI analysis encountered technical difficulties. Please review the interview recording and transcript manually for comprehensive feedback.',
      recommendations: ['Review the interview recording manually', 'Consider technical assessment for specific skills']
    };
  }
}