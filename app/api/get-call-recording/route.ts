// app/api/get-call-recording/route.js
import { NextResponse } from 'next/server';

export async function GET(request) {
  console.log('GET call recording API called');
  
  const { searchParams } = new URL(request.url);
  const callId = searchParams.get('callId');

  console.log('Call ID from query:', callId);

  // Use the test call ID if none provided
  const finalCallId = callId || '019a540f-f099-7559-838b-d7c08215f54a';

  console.log('Using call ID:', finalCallId);

  const VAPI_PRIVATE_TOKEN = process.env.VAPI_PRIVATE_TOKEN;

  if (!VAPI_PRIVATE_TOKEN) {
    console.error('VAPI token missing');
    return NextResponse.json(
      { error: 'VAPI token not configured' },
      { status: 500 }
    );
  }

  try {
    console.log('Fetching call details from Vapi...');
    
    // Fetch call details from Vapi
    const response = await fetch(`https://api.vapi.ai/call/${finalCallId}`, {
      headers: {
        'Authorization': `Bearer ${VAPI_PRIVATE_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });

    console.log('Vapi response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Vapi API error:', errorText);
      throw new Error(`Vapi API error: ${response.status} - ${errorText}`);
    }

    const callData = await response.json();
    console.log('Call data received, checking for recording...');

    // Check if recording exists - try different possible locations
    const recordingUrl = callData.artifact?.recordingUrl || 
                        callData.artifact?.recording?.stereoUrl ||
                        callData.artifact?.recording?.mono?.combinedUrl;

    if (!recordingUrl) {
      console.log('No recording URL found in call data:', callData.artifact);
      return NextResponse.json(
        { 
          error: 'No recording found for this call',
          artifactData: callData.artifact 
        },
        { status: 404 }
      );
    }

    console.log('Recording URL found:', recordingUrl);

    // Fetch the actual audio file
    const audioResponse = await fetch(recordingUrl, {
      headers: {
        'Authorization': `Bearer ${VAPI_PRIVATE_TOKEN}`,
      },
    });

    if (!audioResponse.ok) {
      throw new Error(`Failed to fetch audio: ${audioResponse.status}`);
    }

    // Get audio buffer and content type
    const audioBuffer = await audioResponse.arrayBuffer();
    const contentType = audioResponse.headers.get('content-type') || 'audio/wav';

    console.log('Audio fetched successfully, size:', audioBuffer.byteLength);

    // Create response with audio data
    return new Response(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': audioBuffer.byteLength.toString(),
        'Content-Disposition': `attachment; filename="call-${finalCallId}.wav"`,
      },
    });

  } catch (error) {
    console.error('Error fetching call recording:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch call recording',
        details: error.message,
        callId: finalCallId
      },
      { status: 500 }
    );
  }
}