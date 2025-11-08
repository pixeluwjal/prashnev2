// app/api/vapi/calls/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: callId } = await params;
    const apiKey = process.env.VAPI_API_KEY;

    console.log(`🔍 Fetching VAPI call details for ID: ${callId}`);

    if (!apiKey) {
      console.error('❌ VAPI API key not configured');
      return NextResponse.json(
        { 
          error: 'VAPI API key not configured',
          details: 'Please check your environment variables'
        },
        { status: 500 }
      );
    }

    if (!callId) {
      console.error('❌ Invalid call ID:', callId);
      return NextResponse.json(
        { 
          error: 'Call ID is required',
          details: 'Please provide a valid VAPI call ID'
        },
        { status: 400 }
      );
    }

    // Fetch call details from VAPI
    const callUrl = `https://api.vapi.ai/call/${callId}`;
    console.log(`📞 Calling VAPI URL: ${callUrl}`);

    const callResponse = await fetch(callUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!callResponse.ok) {
      const errorText = await callResponse.text();
      console.error(`❌ VAPI API error (${callResponse.status}):`, errorText);
      
      if (callResponse.status === 404) {
        return NextResponse.json(
          { 
            error: 'Call not found',
            details: `Call with ID ${callId} was not found in VAPI`
          },
          { status: 404 }
        );
      }
      
      return NextResponse.json(
        { 
          error: `VAPI API error: ${callResponse.statusText}`,
          details: errorText
        },
        { status: callResponse.status }
      );
    }

    const callData = await callResponse.json();
    console.log('✅ Successfully fetched call data:', { 
      id: callData.id, 
      status: callData.status,
      hasTranscript: !!callData.transcript,
      hasRecording: !!callData.recordingUrl
    });

    // Fetch transcript if available
    let transcript = callData.transcript;
    let messages: Array<{ role: string; content: string; timestamp: string }> = [];
    
    if (!transcript) {
      try {
        console.log('📝 Attempting to fetch transcript separately...');
        const transcriptResponse = await fetch(`https://api.vapi.ai/call/${callId}/transcript`, {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
        });

        if (transcriptResponse.ok) {
          const transcriptData = await transcriptResponse.json();
          console.log('📝 Transcript API response:', transcriptData);
          
          // Handle different transcript formats
          if (Array.isArray(transcriptData)) {
            messages = transcriptData.map((item: any) => ({
              role: item.role || 'unknown',
              content: item.content || item.message || '',
              timestamp: item.timestamp || item.time || '',
            }));
            
            // Create a readable transcript
            transcript = messages.map(msg => 
              `${msg.role === 'assistant' ? 'Interviewer' : 'Candidate'}: ${msg.content}`
            ).join('\n\n');
          } else if (typeof transcriptData === 'string') {
            transcript = transcriptData;
          } else if (transcriptData.transcript) {
            transcript = transcriptData.transcript;
          } else {
            transcript = JSON.stringify(transcriptData, null, 2);
          }
        }
      } catch (transcriptError) {
        console.warn('⚠️ Could not fetch transcript:', transcriptError);
      }
    }

    // Fetch recording URL if not already in call data
    let recordingUrl = callData.recordingUrl;
    if (!recordingUrl) {
      try {
        console.log('🎵 Attempting to fetch recording URL separately...');
        const recordingResponse = await fetch(`https://api.vapi.ai/call/${callId}/recording`, {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
        });

        if (recordingResponse.ok) {
          const recordingData = await recordingResponse.json();
          console.log('🎵 Recording API response:', recordingData);
          recordingUrl = recordingData.url || recordingData.recordingUrl || '';
        }
      } catch (recordingError) {
        console.warn('⚠️ Could not fetch recording:', recordingError);
      }
    }

    // Structure the response
    const responseData = {
      success: true,
      call: {
        id: callData.id,
        status: callData.status,
        startedAt: callData.startedAt,
        endedAt: callData.endedAt,
        transcript: transcript,
        recordingUrl: recordingUrl,
        summary: callData.summary,
        messages: messages.length > 0 ? messages : callData.messages,
        metadata: {
          assistantId: callData.assistantId,
          assistant: callData.assistant,
          customer: callData.customer,
          type: callData.type,
          orgId: callData.orgId,
        }
      },
      debug: {
        hasTranscript: !!transcript,
        hasRecording: !!recordingUrl,
        transcriptLength: transcript?.length || 0,
        recordingUrl: recordingUrl || 'Not available'
      }
    };

    console.log('📊 Final response data:', responseData.debug);

    return NextResponse.json(responseData);

  } catch (error) {
    console.error('💥 Unexpected error fetching call details:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
}