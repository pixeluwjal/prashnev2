import { collection, query, where, getDocs, addDoc, updateDoc, doc } from 'firebase/firestore';
import { db } from './firebase';

// SIMPLE INTERFACES - ONLY WHAT WE NEED
export interface InterviewData {
  candidate: {
    name: string;
    email: string;
    skills: string[];
    experience: number;
  };
  jobRole: string;
  status: string;
  interviewLink: string;
  candidateId: string;
  hrId: string;
}

// SIMPLE FEEDBACK - JUST CALL ID AND CLOUDINARY URL
export interface FeedbackData {
  vapiCallId: string;
  videoRecordingUrl: string | null;
  interviewId: string;
  candidateName: string;
  jobRole: string;
  hrId: string;
  createdAt: Date;
  status: string;
}

// SIMPLE FETCH - JUST GET THE INTERVIEW
export const fetchInterviewByLinkId = async (linkId: string) => {
  try {
    console.log('🔍 Fetching interview with UUID:', linkId);
    
    const interviewLinkToFind = `${window.location.origin}/interview/${linkId}`;
    
    const q = query(
      collection(db, 'interviews'), 
      where('interviewLink', '==', interviewLinkToFind)
    );
    
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const interviewDoc = querySnapshot.docs[0];
      const interviewData = interviewDoc.data() as InterviewData;
      
      console.log('✅ Interview found:', interviewData.candidate?.name);
      
      return {
        doc: interviewDoc,
        data: interviewData,
        id: interviewDoc.id
      };
    }
    
    console.log('❌ No interview found');
    return null;
  } catch (error) {
    console.error('❌ Error fetching interview:', error);
    throw error;
  }
};

// SIMPLE STORE - JUST CALL ID AND CLOUDINARY URL
export const storeFeedback = async (feedbackData: FeedbackData) => {
  try {
    console.log('💾 Storing feedback...');
    
    const feedbackRef = await addDoc(collection(db, 'feedback'), feedbackData);
    console.log('✅ Feedback stored with ID:', feedbackRef.id);
    
    return feedbackRef.id;
  } catch (error) {
    console.error('❌ Error storing feedback:', error);
    throw error;
  }
};

// SIMPLE UPDATE
export const updateInterview = async (interviewDocId: string, updateData: any) => {
  try {
    await updateDoc(doc(db, 'interviews', interviewDocId), updateData);
    console.log('✅ Interview updated');
  } catch (error) {
    console.error('❌ Error updating interview:', error);
    throw error;
  }
};