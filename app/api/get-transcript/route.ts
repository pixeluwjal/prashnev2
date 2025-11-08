// app/api/get-transcript/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const callId = searchParams.get('callId');

    if (!callId) {
      return NextResponse.json(
        { error: 'Call ID is required' },
        { status: 400 }
      );
    }

    const VAPI_BASE_URL = 'https://api.vapi.ai';
    const VAPI_API_KEY = process.env.VAPI_API_KEY;

    if (!VAPI_API_KEY) {
      console.error('VAPI_API_KEY is not configured');
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    // Fetch call details from VAPI
    const response = await fetch(`${VAPI_BASE_URL}/call/${callId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${VAPI_API_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('VAPI API error:', response.status, errorText);
      
      if (response.status === 404) {
        return NextResponse.json(
          { error: 'Call not found in VAPI' },
          { status: 404 }
        );
      }
      
      return NextResponse.json(
        { error: `VAPI API error: ${response.status}` },
        { status: response.status }
      );
    }

    const callData = await response.json();

    // Extract transcript from the call data
    // VAPI stores transcript in different formats depending on the call type
    let transcript = '';

    // Try to get transcript from messages
    if (callData.messages && Array.isArray(callData.messages)) {
      const transcriptMessages = callData.messages
        .filter((msg: any) => msg.type === 'transcript' || msg.transcript)
        .map((msg: any) => {
          const speaker = msg.role === 'user' ? 'Candidate' : 'Interviewer';
          const text = msg.transcript || msg.content || '';
          return `${speaker}: ${text}`;
        })
        .join('\n\n');
      
      transcript = transcriptMessages;
    }

    // If no transcript in messages, try the transcript field directly
    if (!transcript && callData.transcript) {
      transcript = callData.transcript;
    }

    // If still no transcript, check for recording transcript
    if (!transcript && callData.recording) {
      const recordingResponse = await fetch(`${VAPI_BASE_URL}/recording/${callData.recording.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${VAPI_API_KEY}`,
          'Content-Type': 'application/json',
        },
      });

      if (recordingResponse.ok) {
        const recordingData = await recordingResponse.json();
        if (recordingData.transcript) {
          transcript = recordingData.transcript;
        }
      }
    }

    if (!transcript) {
      return NextResponse.json(
        { error: 'No transcript available for this call' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      transcript: transcript,
      callStatus: callData.status,
      duration: callData.endedAt && callData.startedAt 
        ? new Date(callData.endedAt).getTime() - new Date(callData.startedAt).getTime()
        : null,
    });

  } catch (error) {
    console.error('Error fetching transcript:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}