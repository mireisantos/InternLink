import {
    addDoc,
    collection,
    doc,
    getDoc,
    serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "./firebaseConfig.js";

export async function postInternship({
    title,
    company,
    location,
    duration,
    allowance,
    description,
    category,
    requirements,
    benefits,
    requiresResume,
    contactEmail,
}) {
    const user = auth.currentUser;

    if (!user) {
        throw new Error("You must be logged in to post an internship.");
    }

    const profileSnapshot = await getDoc(doc(db, "users", user.uid));
    if (!profileSnapshot.exists() || profileSnapshot.data().role !== "employer") {
        throw new Error("Only employer accounts can publish internships.");
    }

    // Employers must verify their email before posting (firestore.rules enforces this too).
    await user.reload();
    if (!user.emailVerified) {
        throw new Error("Verify your email address before posting internships. Check your inbox for the verification link.");
    }
    // Refresh the sign-in token so Firestore sees the verified status.
    await user.getIdToken(true);

    const normalizedContactEmail = typeof contactEmail === "string" ? contactEmail.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedContactEmail)) {
        throw new Error("Please enter a valid contact email for applicants.");
    }

    if (!title?.trim()) {
        throw new Error("Internship title is required.");
    }

    if (!company?.trim()) {
        throw new Error("Company name is required.");
    }

    if (!location?.trim()) {
        throw new Error("Location is required.");
    }

    if (!allowance?.trim()) {
        throw new Error("Allowance is required.");
    }

    if (!description?.trim()) {
        throw new Error("Description is required.");
    }

    if (!category?.trim()) {
        throw new Error("Category is required.");
    }

    if (
        !Array.isArray(requirements) ||
        !requirements.every((item) => typeof item === "string")
    ) {
        throw new Error("Requirements must be an array of strings.");
    }

    if (
        !Array.isArray(benefits) ||
        !benefits.every((item) => typeof item === "string")
    ) {
        throw new Error("Benefits must be an array of strings.");
    }

    if (typeof requiresResume !== "boolean") {
        throw new Error("Resume Requirement must be a boolean value.");
    }

    const internshipData = {
        employerId: user.uid,
        title: title.trim(),
        company: company.trim(),
        location: location.trim(),
        duration: duration?.trim() || null,
        allowance: allowance.trim(),
        description: description.trim(),
        category: category.trim(),
        requirements,
        benefits,
        requiresResume,
        contactEmail: normalizedContactEmail,
        isActive: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
    };

    const internshipRef = await addDoc(
        collection(db, "internships"),
        internshipData
    );

    return internshipRef.id;
}