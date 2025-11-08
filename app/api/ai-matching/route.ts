// app/api/ai-matching/route.js
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function POST(request) {
  try {
    const { candidate, jd, minScore } = await request.json();

    if (!candidate || !jd) {
      return NextResponse.json(
        { error: 'Candidate and JD data are required' },
        { status: 400 }
      );
    }

    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.0-flash',
      generationConfig: {
        temperature: 0.3,
        topK: 40,
        topP: 0.95,
      }
    });

    const prompt = `
    Analyze the match between a candidate and a job description. Return ONLY a JSON object with this exact structure:
    {
      "matchScore": number between 0-100,
      "explanation": "brief explanation of the match score",
      "strengths": ["array of key strengths"],
      "weaknesses": ["array of key weaknesses"],
      "skillMatches": ["array of matched skills"],
      "missingSkills": ["array of important missing skills"]
    }

    Candidate Profile:
    - Name: ${candidate.name || 'Not provided'}
    - Experience: ${candidate.experience || 0} years
    - Skills: ${candidate.skills?.join(', ') || 'None'}
    - Education: ${candidate.education?.join(', ') || 'Not provided'}
    - Summary: ${candidate.summary || 'Not provided'}
    - Location: ${candidate.location || 'Not provided'}

    Job Description:
    - Title: ${jd.title}
    - Department: ${jd.department || 'Not specified'}
    - Required Experience: ${jd.experience || 'Not specified'}
    - Required Skills: ${jd.skills?.join(', ') || 'None'}
    - Required Education: ${jd.education || 'Not specified'}
    - Location: ${jd.location || 'Not specified'}
    - Description: ${jd.description}

    Minimum required match score: ${minScore || 50}%

    Analyze based on:
    1. Skills match (40% weight)
    2. Experience relevance (25% weight)
    3. Education alignment (15% weight)
    4. Location compatibility (10% weight)
    5. Overall profile fit (10% weight)

    Be strict but fair in your assessment.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const responseText = response.text();

    // Clean the response to extract JSON
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from AI');
    }

    const matchAnalysis = JSON.parse(jsonMatch[0]);

    return NextResponse.json({ 
      success: true, 
      data: matchAnalysis 
    });

  } catch (error) {
    console.error('Error in AI matching:', error);
    return NextResponse.json(
      { error: 'Failed to analyze match' },
      { status: 500 }
    );
  }
}