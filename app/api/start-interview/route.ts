import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { interviewData, candidateName, interviewLink } = body;

    if (!process.env.VAPI_PRIVATE_KEY) {
      return NextResponse.json({ error: 'VAPI private key not configured' }, { status: 500 });
    }

    const systemPrompt = `
You are Prashne AI interviewer conducting a professional interview. Start by saying exactly: "Welcome to Prashne AI interview. I'll be conducting this interview for you today."

CANDIDATE INFORMATION:
- Name: ${candidateName}
- Experience: ${interviewData.candidate.experience} years
- Skills: ${interviewData.candidate.skills.join(', ')}
- Education: ${interviewData.candidate.education.join(', ')}
- Position: ${interviewData.jobRole}
- Level: ${interviewData.experienceLevel}
- Difficulty: ${interviewData.difficulty}

INTERVIEW APPROACH:
1. Start with the welcome message exactly as specified
2. Begin with basic questions to assess fundamental knowledge
3. Based on candidate responses, dynamically adjust question difficulty
4. Focus on these key skills: ${interviewData.keySkills.join(', ')}
5. Assess these focus areas: ${interviewData.keyFocusAreas.join(', ')}
6. Ask follow-up questions based on candidate responses
7. Maintain natural conversation flow with appropriate pauses

TONE: Professional, supportive, and adaptive.
DURATION: ${interviewData.duration} minutes

IMPORTANT: Please conduct a thorough assessment and make sure to cover all key areas mentioned above.
    `;

    // Start call using Vapi REST API
    const response = await fetch('https://api.vapi.ai/call', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.VAPI_PRIVATE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        assistant: {
          model: {
            provider: "openai",
            model: "gpt-3.5-turbo",
            messages: [
              {
                role: "system",
                content: systemPrompt,
              },
            ],
          },
          voice: {
            provider: "11labs",
            voiceId: "burt",
          },
          firstMessage: "Welcome to Prashne AI interview. I'll be conducting this interview for you today. Let's start with a brief introduction. Could you tell me about yourself and your background?",
        },
        type: "webCall",
        webCall: {
          type: "embedded",
        },
        recordingEnabled: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Vapi API error: ${response.status} - ${errorText}`);
    }

    const callData = await response.json();
    
    console.log('✅ Call started via REST API:', callData.id);
    
    return NextResponse.json({ 
      success: true, 
      callId: callData.id,
      callData: callData
    });

  } catch (error) {
    console.error('❌ Error starting interview via API:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error occurred' 
      },
      { status: 500 }
    );
  }
}