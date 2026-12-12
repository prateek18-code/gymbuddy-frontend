export const GOALS = [
  { value: "weight-loss", label: "Weight loss" },
  { value: "weight-gain", label: "Weight gain" },
  { value: "muscle-gain", label: "Muscle gain" },
  { value: "strength", label: "Strength" },
  { value: "general-fitness", label: "General fitness" },
  { value: "endurance", label: "Endurance" },
];
export const EXPERIENCE = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];
export const WORKOUTS = [
  { value: "weight-training", label: "Weight training" },
  { value: "cardio", label: "Cardio" },
  { value: "crossfit", label: "CrossFit" },
  { value: "calisthenics", label: "Calisthenics" },
  { value: "yoga", label: "Yoga" },
  { value: "functional-training", label: "Functional" },
];
export const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];
export const PREF_GENDERS = [
  { value: "any", label: "Anyone" },
  { value: "male", label: "Men" },
  { value: "female", label: "Women" },
];
export const REPORT_REASONS = [
  { value: "harassment", label: "Harassment" },
  { value: "fake-profile", label: "Fake profile" },
  { value: "inappropriate-behaviour", label: "Inappropriate behaviour" },
  { value: "spam", label: "Spam" },
  { value: "impersonation", label: "Impersonation" },
  { value: "other", label: "Other" },
];
// Fallback when the browser blocks geolocation. Coordinates are [lng, lat], the order the backend expects.
export const CITIES = [
  { name: "Bhopal", coordinates: [77.4126, 23.2599] },
  { name: "Indore", coordinates: [75.8577, 22.7196] },
  { name: "Delhi", coordinates: [77.209, 28.6139] },
  { name: "Mumbai", coordinates: [72.8777, 19.076] },
  { name: "Bengaluru", coordinates: [77.5946, 12.9716] },
  { name: "Hyderabad", coordinates: [78.4867, 17.385] },
  { name: "Pune", coordinates: [73.8567, 18.5204] },
  { name: "Jaipur", coordinates: [75.7873, 26.9124] },
];
export const labelOf = (list, value) => list.find((i) => i.value === value)?.label ?? value;
