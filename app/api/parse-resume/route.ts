// app/api/parse-resume/route.js
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(request) {
  try {
    const { text } = await request.json();

    if (!text) {
      return new Response(JSON.stringify({ error: 'No text provided' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `
    Analyze the following resume text and extract the following information in JSON format:
    {
      "name": "full name",
      "email": "email address",
      "skills": ["list of technical and professional skills"],
      "experience": "total years of experience as number",
      "education": ["list of educational qualifications"],
      "summary": "brief professional summary",
      "location": "current location if mentioned"
    }

    Resume Text:
    ${text.substring(0, 3000)} // Limit text to avoid token limits

    Return only valid JSON, no additional text.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const responseText = response.text();

    // Clean the response to extract JSON
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from AI');
    }

    const parsedData = JSON.parse(jsonMatch[0]);

    return new Response(JSON.stringify({ parsedData }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error parsing resume:', error);
    return new Response(JSON.stringify({ error: 'Failed to parse resume' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}