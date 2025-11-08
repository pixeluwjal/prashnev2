// app/api/interview/route.ts - COMPLETE FIXED VERSION
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  addDoc, 
  updateDoc
} from 'firebase/firestore';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('📨 API called with action:', body.action, 'interviewId:', body.interviewId);

    const { action, interviewId, data } = body;

    if (action === 'getInterview') {
      if (!interviewId) {
        return NextResponse.json({ error: 'interviewId is required' }, { status: 400 });
      }

      console.log('🔍 Looking for interview with ID:', interviewId);

      // Try direct ID first
      try {
        const interviewDoc = await getDoc(doc(db, 'interviews', interviewId));
        
        if (interviewDoc.exists()) {
          const interviewData = interviewDoc.data();
          console.log('✅ Interview found by direct ID:', interviewData);
          return NextResponse.json({ 
            interview: {
              id: interviewDoc.id,
              ...interviewData
            }
          });
        }
      } catch (error) {
        console.log('❌ Error with direct ID lookup:', error);
      }

      // Try uniqueId as fallback
      try {
        const q = query(
          collection(db, 'interviews'), 
          where('uniqueId', '==', interviewId)
        );
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
          const foundDoc = querySnapshot.docs[0];
          const interviewData = foundDoc.data();
          console.log('✅ Interview found by uniqueId:', interviewData);
          return NextResponse.json({ 
            interview: {
              id: foundDoc.id,
              ...interviewData
            }
          });
        }
      } catch (error) {
        console.log('❌ Error with uniqueId lookup:', error);
      }

      console.log('❌ Interview not found with any method');
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }

    if (action === 'updateInterview') {
      if (!interviewId) {
        return NextResponse.json({ error: 'interviewId is required' }, { status: 400 });
      }

      console.log('📝 Updating interview:', interviewId, 'with data:', data);
      
      const updateData = {
        ...data,
        updatedAt: new Date().toISOString()
      };

      await updateDoc(doc(db, 'interviews', interviewId), updateData);

      console.log('✅ Interview updated successfully');
      return NextResponse.json({ success: true });
    }

    if (action === 'createFeedback') {
      if (!data) {
        return NextResponse.json({ error: 'Feedback data required' }, { status: 400 });
      }

      console.log('📝 Creating feedback with data:', data);
      
      try {
        // ADD THE FEEDBACK TO THE 'feedback' COLLECTION
        const feedbackRef = await addDoc(collection(db, 'feedback'), {
          ...data,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });

        console.log('✅ Feedback created with ID:', feedbackRef.id);
        
        return NextResponse.json({ 
          id: feedbackRef.id,
          success: true 
        });
      } catch (firestoreError: any) {
        console.error('❌ Firestore error creating feedback:', firestoreError);
        return NextResponse.json({ 
          error: `Firestore error: ${firestoreError.message}` 
        }, { status: 500 });
      }
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

  } catch (error: any) {
    console.error('💥 API error:', error);
    return NextResponse.json({ 
      error: `Server error: ${error.message}` 
    }, { status: 500 });
  }
}

// GET endpoint remains the same
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const interviewId = searchParams.get('id');
    const action = searchParams.get('action');

    if (action === 'getInterview' && interviewId) {
      console.log('🔍 GET: Looking for interview with ID:', interviewId);

      // Try direct ID first
      const interviewDoc = await getDoc(doc(db, 'interviews', interviewId));
      
      if (interviewDoc.exists()) {
        const interviewData = interviewDoc.data();
        console.log('✅ GET: Interview found by direct ID:', interviewData);
        return NextResponse.json({ 
          interview: {
            id: interviewDoc.id,
            ...interviewData
          }
        });
      }

      // Try uniqueId as fallback
      const q = query(
        collection(db, 'interviews'), 
        where('uniqueId', '==', interviewId)
      );
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const foundDoc = querySnapshot.docs[0];
        const interviewData = foundDoc.data();
        console.log('✅ GET: Interview found by uniqueId:', interviewData);
        return NextResponse.json({ 
          interview: {
            id: foundDoc.id,
            ...interviewData
          }
        });
      }

      console.log('❌ GET: Interview not found');
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }

    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });

  } catch (error: any) {
    console.error('💥 GET API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}