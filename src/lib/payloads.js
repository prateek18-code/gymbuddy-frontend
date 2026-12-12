// Converts form state <-> the exact shapes the backend validates.

export const profileDefaults = {
  gender: "", dateOfBirth: "", bio: "",
  fitnessGoal: "", experienceLevel: "", workoutType: [],
  isCurrentlyGoingToGym: false, gymName: "", showGymName: false,
  city: "",
  location: null, // { coordinates:[lng,lat], label }
};

export const prefDefaults = {
  preferredGender: "any", preferredGoals: [], preferredExperience: [], preferredWorkoutTypes: [],
  maxDistance: 10, ageMin: 18, ageMax: 60,
};

export const buildProfilePayload = (v) => {
  const going = Boolean(v.isCurrentlyGoingToGym);
  const gymName = going ? v.gymName.trim() : "";
  return {
    bio: v.bio.trim(),
    gender: v.gender,
    dateOfBirth: v.dateOfBirth, // YYYY-MM-DD
    fitnessGoal: v.fitnessGoal,
    experienceLevel: v.experienceLevel,
    workoutType: v.workoutType,
    gym: { isCurrentlyGoingToGym: going, gymName, showGymName: going && gymName ? Boolean(v.showGymName) : false },
    ...(v.city?.trim() ? { city: v.city.trim() } : {}),
    ...(v.location ? { location: { coordinates: v.location.coordinates } } : {}),
  };
};

export const buildPrefPayload = (v) => ({
  preferredGender: v.preferredGender,
  preferredGoals: v.preferredGoals,
  preferredExperience: v.preferredExperience,
  preferredWorkoutTypes: v.preferredWorkoutTypes,
  maxDistance: Number(v.maxDistance),
  ageRange: { min: Number(v.ageMin), max: Number(v.ageMax) },
});

export const profileToForm = (p) => ({
  gender: p.gender ?? "",
  dateOfBirth: p.dateOfBirth ? String(p.dateOfBirth).slice(0, 10) : "",
  bio: p.bio ?? "",
  fitnessGoal: p.fitnessGoal ?? "",
  experienceLevel: p.experienceLevel ?? "",
  workoutType: p.workoutType ?? [],
  isCurrentlyGoingToGym: p.gym?.isCurrentlyGoingToGym ?? false,
  gymName: p.gym?.gymName ?? "",
  showGymName: p.gym?.showGymName ?? false,
  city: p.city ?? "",
  location: p.location?.coordinates?.length === 2 ? { coordinates: p.location.coordinates, label: "Saved location" } : null,
});

export const prefToForm = (p) => ({
  preferredGender: p.preferredGender ?? "any",
  preferredGoals: p.preferredGoals ?? [],
  preferredExperience: p.preferredExperience ?? [],
  preferredWorkoutTypes: p.preferredWorkoutTypes ?? [],
  maxDistance: p.maxDistance ?? 10,
  ageMin: p.ageRange?.min ?? 18,
  ageMax: p.ageRange?.max ?? 60,
});

export const ageFromDob = (dob) => {
  if (!dob) return null;
  const d = new Date(dob), t = new Date();
  let a = t.getFullYear() - d.getFullYear();
  if (t.getMonth() < d.getMonth() || (t.getMonth() === d.getMonth() && t.getDate() < d.getDate())) a--;
  return a;
};
