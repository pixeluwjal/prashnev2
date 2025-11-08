// components/CreateInterview.tsx
"use client";
import { useState, useEffect } from "react";
import { collection, query, where, getDocs, addDoc } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { v4 as uuidv4 } from "uuid";
import { motion, AnimatePresence } from "framer-motion";

interface Candidate {
  id: string;
  name: string;
  email: string;
  experience: number;
  skills: string[];
  education: string[];
  summary: string;
  keyFocusAreas?: string[];
}

interface InterviewFormData {
  candidateId: string;
  jobRole: string;
  difficulty: "beginner" | "intermediate" | "advanced" | "expert";
  keyFocusAreas: string[];
  keySkills: string[];
  experienceLevel: "entry" | "mid" | "senior";
  customQuestions: string[];
  duration: number;
}

const steps = ["Select Candidate", "Interview Details", "Review & Create"];

const difficultyOptions = [
  {
    value: "beginner",
    label: "Beginner",
    color: "bg-emerald-500",
    borderColor: "border-emerald-500",
    textColor: "text-emerald-400",
    description: "Basic concepts, foundational questions",
    icon: "⭐",
  },
  {
    value: "intermediate",
    label: "Intermediate",
    color: "bg-blue-500",
    borderColor: "border-blue-500",
    textColor: "text-blue-400",
    description: "Practical scenarios, problem-solving",
    icon: "⭐⭐",
  },
  {
    value: "advanced",
    label: "Advanced",
    color: "bg-orange-500",
    borderColor: "border-orange-500",
    textColor: "text-orange-400",
    description: "Complex problems, architecture design",
    icon: "⭐⭐⭐",
  },
  {
    value: "expert",
    label: "Expert",
    color: "bg-red-500",
    borderColor: "border-red-500",
    textColor: "text-red-400",
    description: "System design, leadership scenarios",
    icon: "⭐⭐⭐⭐",
  },
];

const experienceLevels = [
  {
    value: "entry",
    label: "Entry Level (0-2 years)",
    color: "text-emerald-400",
  },
  { value: "mid", label: "Mid Level (3-7 years)", color: "text-blue-400" },
  { value: "senior", label: "Senior Level (8+ years)", color: "text-red-400" },
];

const defaultFocusAreas = [
  { name: "Technical Skills", description: "Programming, tools, frameworks" },
  { name: "Problem Solving", description: "Analytical thinking, logic" },
  { name: "Communication", description: "Verbal and written skills" },
  { name: "Leadership", description: "Team management, decision making" },
  { name: "Teamwork", description: "Collaboration, conflict resolution" },
  { name: "Cultural Fit", description: "Values, work environment alignment" },
  { name: "Project Management", description: "Planning, execution, delivery" },
];

const skillCategories = {
  Frontend: [
    "JavaScript",
    "React",
    "TypeScript",
    "Vue",
    "Angular",
    "HTML/CSS",
    "SASS",
    "Tailwind",
  ],
  Backend: ["Node.js", "Python", "Java", "C#", "PHP", "Ruby", "Go", "Rust"],
  Database: ["SQL", "MongoDB", "PostgreSQL", "MySQL", "Redis", "Firebase"],
  "Cloud & DevOps": [
    "AWS",
    "Docker",
    "Kubernetes",
    "CI/CD",
    "Terraform",
    "Azure",
    "GCP",
  ],
  Mobile: ["React Native", "Flutter", "iOS", "Android", "Swift", "Kotlin"],
  Other: ["Machine Learning", "Data Analysis", "UI/UX", "Agile", "Scrum"],
};

export default function CreateInterview() {
  const [activeStep, setActiveStep] = useState(0);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [success, setSuccess] = useState(false);
  const [interviewLink, setInterviewLink] = useState("");
  const [customSkill, setCustomSkill] = useState("");
  const [customFocusArea, setCustomFocusArea] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSkillCategory, setSelectedSkillCategory] =
    useState<string>("All");

  const [formData, setFormData] = useState<InterviewFormData>({
    candidateId: "",
    jobRole: "",
    difficulty: "intermediate",
    keyFocusAreas: [],
    keySkills: [],
    experienceLevel: "mid",
    customQuestions: [""],
    duration: 45,
  });

  const [manualCandidate, setManualCandidate] = useState({
    name: "",
    email: "",
    experience: 0,
    skills: [] as string[],
    education: [] as string[],
    keyFocusAreas: [] as string[],
  });

  const [useManualCandidate, setUseManualCandidate] = useState(false);

  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    try {
      setLoading(true);
      const user = auth.currentUser;
      if (!user) return;

      const candidatesQuery = query(
        collection(db, "candidates"),
        where("hrId", "==", user.uid)
      );

      const querySnapshot = await getDocs(candidatesQuery);
      const candidatesData: Candidate[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        candidatesData.push({
          id: doc.id,
          name: data.name || "",
          email: data.email || "",
          experience: data.experience || 0,
          skills: data.skills || [],
          education: data.education || [],
          summary: data.summary || "",
          keyFocusAreas: data.keyFocusAreas || [],
        });
      });

      setCandidates(candidatesData);
    } catch (error) {
      console.error("Error fetching candidates:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    setActiveStep((prev) => prev + 1);
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleFormChange = (field: keyof InterviewFormData, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleManualCandidateChange = (field: string, value: any) => {
    setManualCandidate((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const addCustomQuestion = () => {
    setFormData((prev) => ({
      ...prev,
      customQuestions: [...prev.customQuestions, ""],
    }));
  };

  const updateCustomQuestion = (index: number, value: string) => {
    const newQuestions = [...formData.customQuestions];
    newQuestions[index] = value;
    setFormData((prev) => ({
      ...prev,
      customQuestions: newQuestions,
    }));
  };

  const removeCustomQuestion = (index: number) => {
    const newQuestions = formData.customQuestions.filter((_, i) => i !== index);
    setFormData((prev) => ({
      ...prev,
      customQuestions: newQuestions,
    }));
  };

  const toggleSkill = (skill: string) => {
    const newSkills = formData.keySkills.includes(skill)
      ? formData.keySkills.filter((s) => s !== skill)
      : [...formData.keySkills, skill];
    handleFormChange("keySkills", newSkills);
  };

  const toggleFocusArea = (area: string) => {
    const newAreas = formData.keyFocusAreas.includes(area)
      ? formData.keyFocusAreas.filter((a) => a !== area)
      : [...formData.keyFocusAreas, area];
    handleFormChange("keyFocusAreas", newAreas);
  };

  const addCustomSkill = () => {
    if (
      customSkill.trim() &&
      !formData.keySkills.includes(customSkill.trim())
    ) {
      handleFormChange("keySkills", [
        ...formData.keySkills,
        customSkill.trim(),
      ]);
      setCustomSkill("");
    }
  };

  const removeSkill = (skillToRemove: string) => {
    handleFormChange(
      "keySkills",
      formData.keySkills.filter((skill) => skill !== skillToRemove)
    );
  };

  const addCustomFocusArea = () => {
    if (
      customFocusArea.trim() &&
      !formData.keyFocusAreas.includes(customFocusArea.trim())
    ) {
      handleFormChange("keyFocusAreas", [
        ...formData.keyFocusAreas,
        customFocusArea.trim(),
      ]);
      setCustomFocusArea("");
    }
  };

  const removeFocusArea = (areaToRemove: string) => {
    handleFormChange(
      "keyFocusAreas",
      formData.keyFocusAreas.filter((area) => area !== areaToRemove)
    );
  };

  const generateInterviewLink = (docId: string) => {
    return `${window.location.origin}/interview/${docId}`;
  };

  const handleCreateInterview = async () => {
    try {
      setCreating(true);
      const user = auth.currentUser;
      if (!user) throw new Error("User not authenticated");

      let candidateData: Candidate;

      if (useManualCandidate) {
        candidateData = {
          id: `manual_${Date.now()}`,
          name: manualCandidate.name,
          email: manualCandidate.email,
          experience: manualCandidate.experience,
          skills: manualCandidate.skills,
          education: manualCandidate.education,
          summary: "",
          keyFocusAreas: manualCandidate.keyFocusAreas,
        };
      } else {
        const selectedCandidate = candidates.find(
          (c) => c.id === formData.candidateId
        );
        if (!selectedCandidate) throw new Error("Candidate not found");
        candidateData = selectedCandidate;
      }

      const interviewData = {
        ...formData,
        candidate: candidateData,
        hrId: user.uid,
        status: "scheduled",
        createdAt: new Date(),
        // Don't store uniqueId or interviewLink in the document
      };

      // Add document and get the auto-generated document ID
      const docRef = await addDoc(collection(db, "interviews"), interviewData);

      // Use the Firestore document ID as the interview link
      const interviewLink = generateInterviewLink(docRef.id);
      setInterviewLink(interviewLink);
      setSuccess(true);
      handleNext();
    } catch (error) {
      console.error("Error creating interview:", error);
      alert("Error creating interview. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  const filteredCandidates = candidates.filter(
    (candidate) =>
      candidate.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      candidate.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      candidate.skills.some((skill) =>
        skill.toLowerCase().includes(searchTerm.toLowerCase())
      )
  );

  const allSkills = Object.values(skillCategories).flat();
  const filteredSkills =
    selectedSkillCategory === "All"
      ? allSkills
      : skillCategories[
          selectedSkillCategory as keyof typeof skillCategories
        ] || [];

  const selectedCandidate = candidates.find(
    (c) => c.id === formData.candidateId
  );

  const renderStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <div className="space-y-6">
            <label className="flex items-center space-x-3 mb-6 cursor-pointer p-4 rounded-xl border border-gray-800 hover:border-purple-600 transition-colors">
              <input
                type="checkbox"
                checked={useManualCandidate}
                onChange={(e) => setUseManualCandidate(e.target.checked)}
                className="w-5 h-5 text-purple-600 rounded focus:ring-purple-500 bg-gray-800 border-gray-700"
              />
              <div>
                <div className="text-lg font-semibold text-white">
                  Add candidate manually
                </div>
                <div className="text-sm text-gray-400">
                  Create a new candidate profile instead of selecting from
                  existing ones
                </div>
              </div>
            </label>

            <AnimatePresence mode="wait">
              {useManualCandidate ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <h3 className="text-2xl font-bold text-white mb-4">
                      Candidate Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={manualCandidate.name}
                          onChange={(e) =>
                            handleManualCandidateChange("name", e.target.value)
                          }
                          placeholder="Enter candidate's full name"
                          className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-purple-600 transition-colors text-white placeholder-gray-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={manualCandidate.email}
                          onChange={(e) =>
                            handleManualCandidateChange("email", e.target.value)
                          }
                          placeholder="candidate@email.com"
                          className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-purple-600 transition-colors text-white placeholder-gray-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Years of Experience
                        </label>
                        <input
                          type="number"
                          value={manualCandidate.experience}
                          onChange={(e) =>
                            handleManualCandidateChange(
                              "experience",
                              parseInt(e.target.value) || 0
                            )
                          }
                          className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-purple-600 transition-colors text-white"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="mb-6">
                    <h3 className="text-2xl font-bold text-white mb-2">
                      Select Candidate
                    </h3>
                    <p className="text-gray-400 mb-4">
                      Choose from your existing candidates or search by name,
                      email, or skills
                    </p>

                    <div className="relative max-w-2xl mb-6">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <svg
                          className="h-5 w-5 text-gray-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                          />
                        </svg>
                      </div>
                      <input
                        type="text"
                        placeholder="Search candidates by name, email, or skills..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-purple-600 transition-colors text-white placeholder-gray-500"
                      />
                    </div>
                  </div>

                  {loading ? (
                    <div className="flex justify-center items-center py-12">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                    </div>
                  ) : filteredCandidates.length === 0 ? (
                    <div
                      className={`mb-6 p-4 rounded-lg border ${
                        searchTerm
                          ? "bg-blue-900/20 border-blue-800"
                          : "bg-gray-800 border-gray-700"
                      }`}
                    >
                      <p className="text-gray-300">
                        {searchTerm
                          ? "No candidates match your search. Try different keywords or add manually."
                          : "No candidates found. Please upload resumes first or use manual entry above."}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredCandidates.map((candidate) => (
                        <div
                          key={candidate.id}
                          className={`cursor-pointer border-2 rounded-xl transition-all duration-300 hover:shadow-lg hover:scale-105 ${
                            formData.candidateId === candidate.id
                              ? "border-purple-600 bg-gradient-to-br from-purple-900/30 to-gray-800"
                              : "border-gray-700 bg-gray-800 hover:border-gray-600"
                          }`}
                          onClick={() =>
                            handleFormChange("candidateId", candidate.id)
                          }
                        >
                          <div className="p-4">
                            <div className="flex items-center gap-3 mb-3">
                              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center text-white font-bold text-lg">
                                {candidate.name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-white truncate">
                                  {candidate.name}
                                </h4>
                                <p className="text-sm text-gray-400 truncate">
                                  {candidate.email}
                                </p>
                              </div>
                              {formData.candidateId === candidate.id && (
                                <svg
                                  className="w-6 h-6 text-purple-600"
                                  fill="currentColor"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                              )}
                            </div>

                            <div className="flex items-center gap-2 mb-3">
                              <svg
                                className="w-4 h-4 text-gray-500"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                                />
                              </svg>
                              <span className="text-sm text-gray-400">
                                {candidate.experience} years experience
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1">
                              {candidate.skills
                                .slice(0, 4)
                                .map((skill, index) => (
                                  <span
                                    key={index}
                                    className="px-2 py-1 text-xs bg-blue-900/50 text-blue-300 rounded-full border border-blue-800"
                                  >
                                    {skill}
                                  </span>
                                ))}
                              {candidate.skills.length > 4 && (
                                <span className="px-2 py-1 text-xs bg-gray-700 text-gray-300 rounded-full border border-gray-600">
                                  +{candidate.skills.length - 4}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );

      case 1:
        return (
          <div className="space-y-6">
            {/* Basic Information */}
            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
              <h3 className="text-2xl font-bold text-white mb-4">
                Interview Configuration
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Job Role
                  </label>
                  <input
                    type="text"
                    value={formData.jobRole}
                    onChange={(e) =>
                      handleFormChange("jobRole", e.target.value)
                    }
                    placeholder="e.g., Frontend Developer, Data Scientist"
                    className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-purple-600 transition-colors text-white placeholder-gray-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Experience Level
                  </label>
                  <select
                    value={formData.experienceLevel}
                    onChange={(e) =>
                      handleFormChange("experienceLevel", e.target.value)
                    }
                    className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-purple-600 transition-colors text-white"
                  >
                    {experienceLevels.map((level) => (
                      <option key={level.value} value={level.value}>
                        {level.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    value={formData.duration}
                    onChange={(e) =>
                      handleFormChange("duration", parseInt(e.target.value))
                    }
                    className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-purple-600 transition-colors text-white"
                  />
                </div>
              </div>

              <div>
                <h4 className="text-lg font-semibold text-white mb-3">
                  Interview Difficulty
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {difficultyOptions.map((option) => (
                    <div
                      key={option.value}
                      className={`cursor-pointer border-2 rounded-xl p-4 transition-all duration-300 hover:scale-105 ${
                        formData.difficulty === option.value
                          ? `${option.borderColor} bg-gradient-to-br from-gray-800 to-gray-900`
                          : "border-gray-700 bg-gray-800 hover:border-gray-600"
                      }`}
                      onClick={() =>
                        handleFormChange("difficulty", option.value)
                      }
                    >
                      <div className="text-center">
                        <div className={`text-2xl mb-2 ${option.textColor}`}>
                          {option.icon}
                        </div>
                        <h5 className="font-semibold text-white mb-1">
                          {option.label}
                        </h5>
                        <p className="text-sm text-gray-400">
                          {option.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Focus Areas */}
              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                <h3 className="text-xl font-bold text-white mb-3">
                  Focus Areas
                </h3>
                <p className="text-gray-400 mb-4">
                  Select key areas to assess during the interview
                </p>

                <div className="space-y-3 mb-4">
                  {defaultFocusAreas.map((area) => (
                    <div
                      key={area.name}
                      className={`cursor-pointer border rounded-lg p-3 transition-all duration-200 hover:border-purple-600 ${
                        formData.keyFocusAreas.includes(area.name)
                          ? "border-purple-600 bg-purple-900/20"
                          : "border-gray-700 bg-gray-900"
                      }`}
                      onClick={() => toggleFocusArea(area.name)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-white">
                            {area.name}
                          </div>
                          <div className="text-sm text-gray-400">
                            {area.description}
                          </div>
                        </div>
                        {formData.keyFocusAreas.includes(area.name) && (
                          <svg
                            className="w-5 h-5 text-purple-600"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={customFocusArea}
                    onChange={(e) => setCustomFocusArea(e.target.value)}
                    placeholder="Add custom focus area..."
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        addCustomFocusArea();
                      }
                    }}
                    className="flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-purple-600 transition-colors text-white placeholder-gray-500"
                  />
                  <button
                    onClick={addCustomFocusArea}
                    disabled={!customFocusArea.trim()}
                    className="px-4 py-2 border border-purple-600 text-purple-400 rounded-lg hover:bg-purple-600 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Add
                  </button>
                </div>

                {formData.keyFocusAreas.length > 0 && (
                  <div>
                    <p className="text-sm text-gray-400 mb-2">
                      Selected Areas ({formData.keyFocusAreas.length}):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {formData.keyFocusAreas.map((area, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-purple-900/50 text-purple-300 rounded-full text-sm border border-purple-800"
                        >
                          {area}
                          <button
                            onClick={() => removeFocusArea(area)}
                            className="hover:text-purple-100 transition-colors"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Skills Assessment */}
              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                <h3 className="text-xl font-bold text-white mb-3">
                  Skills to Assess
                </h3>
                <p className="text-gray-400 mb-4">
                  Select technologies and skills to evaluate
                </p>

                {/* Skill Categories */}
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-300 mb-2">
                    Categories:
                  </p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {["All", ...Object.keys(skillCategories)].map(
                      (category) => (
                        <button
                          key={category}
                          onClick={() => setSelectedSkillCategory(category)}
                          className={`px-3 py-1 rounded-full text-sm transition-colors ${
                            selectedSkillCategory === category
                              ? "bg-purple-600 text-white"
                              : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                          }`}
                        >
                          {category}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Skills Grid */}
                <div className="max-h-48 overflow-y-auto mb-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {filteredSkills.map((skill) => (
                      <button
                        key={skill}
                        onClick={() => toggleSkill(skill)}
                        className={`p-2 rounded-lg border text-sm transition-all duration-200 hover:scale-105 ${
                          formData.keySkills.includes(skill)
                            ? "border-blue-500 bg-blue-900/30 text-blue-300"
                            : "border-gray-700 bg-gray-900 text-gray-300 hover:border-gray-600"
                        }`}
                      >
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Skill Input */}
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={customSkill}
                    onChange={(e) => setCustomSkill(e.target.value)}
                    placeholder="Add custom skill..."
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        addCustomSkill();
                      }
                    }}
                    className="flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-purple-600 transition-colors text-white placeholder-gray-500"
                  />
                  <button
                    onClick={addCustomSkill}
                    disabled={!customSkill.trim()}
                    className="px-4 py-2 border border-blue-600 text-blue-400 rounded-lg hover:bg-blue-600 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Add
                  </button>
                </div>

                {formData.keySkills.length > 0 && (
                  <div>
                    <p className="text-sm text-gray-400 mb-2">
                      Selected Skills ({formData.keySkills.length}):
                    </p>
                    <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
                      {formData.keySkills.map((skill, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-green-900/50 text-green-300 rounded-full text-sm border border-green-800"
                        >
                          {skill}
                          <button
                            onClick={() => removeSkill(skill)}
                            className="hover:text-green-100 transition-colors"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Custom Questions */}
            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
              <h3 className="text-xl font-bold text-white mb-3">
                Custom Questions
              </h3>
              <p className="text-gray-400 mb-4">
                Add specific questions for this candidate (optional)
              </p>

              {formData.customQuestions.map((question, index) => (
                <div key={index} className="flex gap-3 mb-4">
                  <textarea
                    value={question}
                    onChange={(e) =>
                      updateCustomQuestion(index, e.target.value)
                    }
                    placeholder="Enter your custom interview question..."
                    rows={3}
                    className="flex-1 px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-purple-600 transition-colors text-white placeholder-gray-500 resize-none"
                  />
                  {formData.customQuestions.length > 1 && (
                    <button
                      onClick={() => removeCustomQuestion(index)}
                      className="px-3 py-1 text-red-400 hover:bg-red-900/30 rounded-lg transition-colors self-start mt-2"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}

              <button
                onClick={addCustomQuestion}
                className="flex items-center gap-2 px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Add Another Question
              </button>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <h3 className="text-3xl font-bold text-white mb-2">
              Interview Summary
            </h3>
            <p className="text-gray-400 mb-6">
              Review the interview details before creating
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Candidate Summary */}
              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                <div className="flex items-center gap-2 mb-4">
                  <svg
                    className="w-6 h-6 text-purple-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                  <h4 className="text-xl font-bold text-purple-400">
                    Candidate Details
                  </h4>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-300">Name:</span>
                    <span className="text-white">
                      {useManualCandidate
                        ? manualCandidate.name
                        : selectedCandidate?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-300">Email:</span>
                    <span className="text-white">
                      {useManualCandidate
                        ? manualCandidate.email
                        : selectedCandidate?.email}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-300">
                      Experience:
                    </span>
                    <span className="text-white">
                      {useManualCandidate
                        ? manualCandidate.experience
                        : selectedCandidate?.experience}{" "}
                      years
                    </span>
                  </div>
                </div>
              </div>

              {/* Interview Settings */}
              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                <div className="flex items-center gap-2 mb-4">
                  <svg
                    className="w-6 h-6 text-purple-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  <h4 className="text-xl font-bold text-purple-400">
                    Interview Settings
                  </h4>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-300">
                      Job Role:
                    </span>
                    <span className="text-white">{formData.jobRole}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-gray-300">
                      Difficulty:
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-sm text-white ${
                        difficultyOptions.find(
                          (d) => d.value === formData.difficulty
                        )?.color
                      }`}
                    >
                      {
                        difficultyOptions.find(
                          (d) => d.value === formData.difficulty
                        )?.label
                      }
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-300">
                      Experience Level:
                    </span>
                    <span className="text-white">
                      {
                        experienceLevels.find(
                          (l) => l.value === formData.experienceLevel
                        )?.label
                      }
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-300">
                      Duration:
                    </span>
                    <span className="text-white">
                      {formData.duration} minutes
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Assessment Areas */}
            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
              <h4 className="text-xl font-bold text-purple-400 mb-4">
                Assessment Plan
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h5 className="font-semibold text-white mb-3">Focus Areas</h5>
                  <div className="flex flex-wrap gap-2">
                    {formData.keyFocusAreas.map((area, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-purple-900/50 text-purple-300 rounded-full text-sm border border-purple-800 font-medium"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <h5 className="font-semibold text-white mb-3">
                    Skills to Assess
                  </h5>
                  <div className="flex flex-wrap gap-2">
                    {formData.keySkills.map((skill, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-blue-900/50 text-blue-300 rounded-full text-sm border border-blue-800 font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {formData.customQuestions.some((q) => q.trim() !== "") && (
              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                <h4 className="text-xl font-bold text-purple-400 mb-4">
                  Custom Questions
                </h4>
                <ul className="list-disc list-inside space-y-2 pl-4">
                  {formData.customQuestions
                    .filter((q) => q.trim() !== "")
                    .map((question, index) => (
                      <li key={index} className="text-gray-300">
                        {question}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        );

      case 3:
        return (
          <div className="text-center py-8">
            {success ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="w-20 h-20 bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6 border border-green-800">
                  <svg
                    className="w-12 h-12 text-green-400"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <h3 className="text-4xl font-bold text-green-400 mb-4">
                  Interview Created Successfully!
                </h3>
                <p className="text-xl text-gray-300 mb-8">
                  The interview has been scheduled and a unique link has been
                  generated.
                </p>

                <div className="bg-gray-800 p-8 rounded-2xl border border-gray-700 max-w-2xl mx-auto">
                  <div className="flex items-center justify-center gap-3 mb-6">
                    <svg
                      className="w-8 h-8 text-purple-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                      />
                    </svg>
                    <h4 className="text-2xl font-bold text-white">
                      Interview Link
                    </h4>
                  </div>

                  <div className="bg-gray-900 p-4 rounded-lg border border-gray-600 mb-6">
                    <input
                      type="text"
                      value={interviewLink}
                      readOnly
                      className="w-full bg-transparent border-none outline-none text-gray-300"
                    />
                  </div>

                  <div className="flex gap-4 justify-center flex-wrap">
                    <button
                      onClick={() =>
                        navigator.clipboard.writeText(interviewLink)
                      }
                      className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                        />
                      </svg>
                      Copy Link
                    </button>

                    <button
                      onClick={() => window.open(interviewLink, "_blank")}
                      className="px-6 py-3 border border-purple-600 text-purple-400 rounded-lg hover:bg-purple-600 hover:text-white transition-colors"
                    >
                      Test Interview
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setActiveStep(0);
                    setSuccess(false);
                    setFormData({
                      candidateId: "",
                      jobRole: "",
                      difficulty: "intermediate",
                      keyFocusAreas: [],
                      keySkills: [],
                      experienceLevel: "mid",
                      customQuestions: [""],
                      duration: 45,
                    });
                    setManualCandidate({
                      name: "",
                      email: "",
                      experience: 0,
                      skills: [],
                      education: [],
                      keyFocusAreas: [],
                    });
                    setSearchTerm("");
                    setSelectedSkillCategory("All");
                  }}
                  className="mt-8 px-8 py-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-lg font-semibold"
                >
                  Create Another Interview
                </button>
              </motion.div>
            ) : (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-600"></div>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#111113] py-8">
      <div className="max-w-6xl mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="text-center mb-8">
            <h1 className="text-5xl font-bold text-white mb-4">
              Create New Interview
            </h1>
            <p className="text-xl text-gray-400">
              Design a personalized AI-powered interview experience
            </p>
          </div>

          {/* Stepper */}
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center">
              {steps.map((step, index) => (
                <div key={step} className="flex items-center">
                  <div
                    className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                      index === activeStep
                        ? "border-purple-600 bg-purple-600 text-white"
                        : index < activeStep
                        ? "border-green-500 bg-green-500 text-white"
                        : "border-gray-600 bg-gray-800 text-gray-400"
                    }`}
                  >
                    {index < activeStep ? (
                      <svg
                        className="w-5 h-5"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : (
                      index + 1
                    )}
                  </div>
                  <span
                    className={`ml-3 font-medium ${
                      index === activeStep
                        ? "text-purple-400"
                        : index < activeStep
                        ? "text-green-400"
                        : "text-gray-500"
                    }`}
                  >
                    {step}
                  </span>
                  {index < steps.length - 1 && (
                    <div
                      className={`w-16 h-0.5 mx-6 ${
                        index < activeStep ? "bg-green-500" : "bg-gray-600"
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-900 rounded-2xl shadow-2xl p-6 md:p-8 min-h-96 border border-gray-800">
            {renderStepContent(activeStep)}

            {activeStep < 3 && !success && (
              <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-800">
                <button
                  onClick={handleBack}
                  disabled={activeStep === 0}
                  className={`px-8 py-3 rounded-lg font-semibold transition-colors ${
                    activeStep === 0
                      ? "bg-gray-800 text-gray-500 cursor-not-allowed"
                      : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                  }`}
                >
                  Back
                </button>

                <button
                  onClick={
                    activeStep === steps.length - 1
                      ? handleCreateInterview
                      : handleNext
                  }
                  disabled={
                    (activeStep === 0 &&
                      !useManualCandidate &&
                      !formData.candidateId) ||
                    (activeStep === 0 &&
                      useManualCandidate &&
                      (!manualCandidate.name || !manualCandidate.email)) ||
                    (activeStep === 1 && !formData.jobRole) ||
                    creating
                  }
                  className="px-8 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {creating ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Creating...
                    </div>
                  ) : activeStep === steps.length - 1 ? (
                    "Create Interview"
                  ) : (
                    "Continue"
                  )}
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
