import { NextRequest, NextResponse } from 'next/server';
import { collection, addDoc, updateDoc, doc, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface StoreInterviewDataRequest {
  interviewId: string;
  candidateId: string;
  hrId: string;
  vapiCallId: string;
  videoRecordingUrl: string | null;
  interviewDocId: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: StoreInterviewDataRequest = await request.json();
    const {
      interviewId,
      candidateId,
      hrId,
      vapiCallId,
      videoRecordingUrl,
      interviewDocId
    } = body;

    console.log('📦 Storing interview data via API...');
    console.log('📞 Call ID:', vapiCallId);
    console.log('🎥 Video URL:', videoRecordingUrl);

    // Step 1: Store in feedback collection
    const feedbackData = {
      interviewId,
      candidateId,
      hrId,
      vapiCallId,
      videoRecordingUrl,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const feedbackRef = await addDoc(collection(db, 'feedback'), feedbackData);
    console.log('✅ Feedback stored with ID:', feedbackRef.id);

    // Step 2: Update interview document
    const updateData: any = {
      vapiCallId,
      status: 'completed',
      completedAt: new Date(),
      updatedAt: new Date(),
      feedbackId: feedbackRef.id
    };
    
    if (videoRecordingUrl) {
      updateData.videoRecordingUrl = videoRecordingUrl;
    }

    await updateDoc(doc(db, 'interviews', interviewDocId), updateData);
    console.log('✅ Interview document updated');

    return NextResponse.json({
      success: true,
      feedbackId: feedbackRef.id,
      message: 'Interview data stored successfully'
    });

  } catch (error: any) {
    console.error('❌ API Error storing interview data:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message
      },
      { status: 500 }
    );
  }
}