// app/api/generate-jd/route.js
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function POST(request) {
  try {
    const { prompt } = await request.json();

    if (!prompt) {
      return NextResponse.json(
        { error: 'No prompt provided' },
        { status: 400 }
      );
    }

    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.0-flash',
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
      }
    });

    const systemPrompt = `
    Create a professional job description based on the user's prompt. 
    Return ONLY a JSON object with this exact structure:
    {
      "title": "Job Title",
      "department": "Department",
      "location": "Location",
      "salary": "Salary Range",
      "experience": "Experience Required",
      "education": "Education Required",
      "description": "Detailed job description",
      "requirements": "Key requirements and qualifications",
      "skills": ["skill1", "skill2", "skill3", "skill4", "skill5"]
    }

    Make it professional, realistic, and suitable for the described role.
    User's prompt: "${prompt}"
    `;

    const result = await model.generateContent(systemPrompt);
    const response = await result.response;
    const responseText = response.text();

    // Clean the response to extract JSON
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from AI');
    }

    const jdData = JSON.parse(jsonMatch[0]);

    return NextResponse.json({ success: true, data: jdData });

  } catch (error) {
    console.error('Error generating JD:', error);
    return NextResponse.json(
      { error: 'Failed to generate job description' },
      { status: 500 }
    );
  }
}