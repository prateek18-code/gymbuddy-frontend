import { useState } from "react";
import { Controller } from "react-hook-form";
import { LocateFixed, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import { CITIES, EXPERIENCE, GENDERS, GOALS, PREF_GENDERS, WORKOUTS } from "@/lib/constants";
import { ageFromDob } from "@/lib/payloads";
import { nearestCity } from "@/lib/geo";
import { ChipGroup, Field, Toggle, inputCls } from "@/components/ui/Field";
import Button from "@/components/ui/Button";

const Group = ({ label, error, hint, children }) => (
  <div>
    <p className="mb-2 text-sm font-semibold">{label}</p>
    {children}
    {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    {error && <p role="alert" className="mt-1.5 text-xs font-medium text-rose">{error}</p>}
  </div>
);

export function AboutFields({ control, register, errors }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-5">
      <Controller name="gender" control={control} rules={{ required: "Pick one" }}
        render={({ field }) => (
          <Group label="Gender" error={errors.gender?.message}><ChipGroup options={GENDERS} value={field.value} onChange={field.onChange} /></Group>
        )} />
      <Field label="Date of birth" error={errors.dateOfBirth?.message} hint="You must be 18 or older">
        <input type="date" max={today} className={inputCls}
          {...register("dateOfBirth", {
            required: "Enter your date of birth",
            validate: (v) => (ageFromDob(v) ?? 0) >= 18 || "You must be at least 18 years old",
          })} />
      </Field>
      <Field label="Bio" error={errors.bio?.message} hint="Optional · max 250 characters">
        <textarea rows={3} placeholder="Push/pull/legs, early mornings, always up for a spot." className={inputCls}
          {...register("bio", { maxLength: { value: 250, message: "Max 250 characters" } })} />
      </Field>
    </div>
  );
}

export function TrainingFields({ control, register, errors, watch }) {
  const going = watch("isCurrentlyGoingToGym");
  return (
    <div className="space-y-5">
      <Controller name="fitnessGoal" control={control} rules={{ required: "Pick your main goal" }}
        render={({ field }) => (
          <Group label="Main goal" error={errors.fitnessGoal?.message}><ChipGroup options={GOALS} value={field.value} onChange={field.onChange} /></Group>
        )} />
      <Controller name="experienceLevel" control={control} rules={{ required: "Pick your level" }}
        render={({ field }) => (
          <Group label="Experience" error={errors.experienceLevel?.message}><ChipGroup options={EXPERIENCE} value={field.value} onChange={field.onChange} /></Group>
        )} />
      <Controller name="workoutType" control={control} rules={{ validate: (v) => v?.length > 0 || "Pick at least one" }}
        render={({ field }) => (
          <Group label="How you train" error={errors.workoutType?.message}><ChipGroup multiple options={WORKOUTS} value={field.value} onChange={field.onChange} /></Group>
        )} />

      <div className="rounded-2xl border border-line bg-card p-4">
        <Controller name="isCurrentlyGoingToGym" control={control}
          render={({ field }) => (
            <div className="flex items-center justify-between gap-4">
              <div><p className="text-sm font-semibold">I go to a gym right now</p><p className="text-xs text-muted">Optional</p></div>
              <Toggle checked={field.value} onChange={field.onChange} label="I go to a gym" />
            </div>
          )} />
        {going && (
          <div className="mt-4 space-y-4 border-t border-line pt-4">
            <Field label="Gym name" error={errors.gymName?.message}>
              <input placeholder="e.g. Cult Fit, Arera Colony" className={inputCls}
                {...register("gymName", { maxLength: { value: 100, message: "Max 100 characters" } })} />
            </Field>
            <Controller name="showGymName" control={control}
              render={({ field }) => (
                <div className="flex items-center justify-between gap-4">
                  <div><p className="text-sm font-semibold">Show gym name to matches</p><p className="text-xs text-muted">Hidden by default. Needs a gym name.</p></div>
                  <Toggle checked={field.value} onChange={field.onChange} label="Show gym name" />
                </div>
              )} />
          </div>
        )}
      </div>
    </div>
  );
}

export function LocationField({ control, setValue, getValues }) {
  const [busy, setBusy] = useState(false);

  // Suggest a city from the coordinates (only when the city box is still empty)
  const fillCity = (coordinates, presetName) => {
    if (!setValue || getValues("city")) return;
    const city = presetName || nearestCity(coordinates);
    if (city) setValue("city", city, { shouldDirty: true, shouldValidate: true });
  };
  return (
    <Controller name="location" control={control} rules={{ validate: (v) => Boolean(v?.coordinates) || "Set your location to see people nearby" }}
      render={({ field, fieldState }) => {
        const locate = () => {
          if (!navigator.geolocation) return toast.error("This browser can't share location. Pick a city instead.");
          setBusy(true);
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              setBusy(false);
              const coordinates = [pos.coords.longitude, pos.coords.latitude];
              field.onChange({ coordinates, label: "Current location" });
              fillCity(coordinates);
            },
            () => { setBusy(false); toast.error("Location blocked. Pick the nearest city below."); },
            { enableHighAccuracy: true, timeout: 10000 },
          );
        };
        return (
          <Group label="Where do you train?" error={fieldState.error?.message}
            hint="Used only to find people within your distance. Others see distance, never your coordinates.">
            <div className="space-y-3">
              <Button type="button" variant="outline" onClick={locate} loading={busy} className="w-full"><LocateFixed className="size-4.5" />Use my current location</Button>
              <select className={inputCls} aria-label="Pick a city" value={CITIES.find((c) => c.name === field.value?.label)?.name ?? ""}
                onChange={(e) => { const c = CITIES.find((x) => x.name === e.target.value); if (c) { field.onChange({ coordinates: c.coordinates, label: c.name }); fillCity(c.coordinates, c.name); } }}>
                <option value="">…or pick the nearest city</option>
                {CITIES.map((c) => <option key={c.name}>{c.name}</option>)}
              </select>
              {field.value?.coordinates && (
                <p className="flex items-center gap-2 rounded-xl bg-teal/12 px-3 py-2 text-sm font-semibold text-teal">
                  <MapPin className="size-4" />{field.value.label} · {field.value.coordinates[1].toFixed(3)}, {field.value.coordinates[0].toFixed(3)}
                </p>
              )}
            </div>
          </Group>
        );
      }} />
  );
}

export function CityField({ control }) {
  return (
    <Controller name="city" control={control}
      rules={{ required: "Enter your city", maxLength: { value: 60, message: "Max 60 characters" }, validate: (v) => v.trim().length > 0 || "Enter your city" }}
      render={({ field, fieldState }) => (
        <Field label="Your city" error={fieldState.error?.message} hint="You'll be listed with people in this city (nearest first) when your visibility is on.">
          <input {...field} autoComplete="address-level2" placeholder="e.g. Bhopal" className={inputCls} />
        </Field>
      )} />
  );
}

export function PreferenceFields({ control, register, errors, watch }) {
  const dist = watch("maxDistance");
  return (
    <div className="space-y-6">
      <Controller name="preferredGender" control={control}
        render={({ field }) => <Group label="Show me"><ChipGroup options={PREF_GENDERS} value={field.value} onChange={field.onChange} /></Group>} />

      <Group label={`Within ${dist} km`} hint="Both of you must be inside each other's distance.">
        <input type="range" min={1} max={50} step={1} className="w-full accent-[var(--accent)]" aria-label="Maximum distance in kilometres"
          {...register("maxDistance", { valueAsNumber: true })} />
      </Group>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Min age" error={errors.ageMin?.message}>
          <input type="number" min={18} max={100} className={inputCls}
            {...register("ageMin", { valueAsNumber: true, required: "Required", min: { value: 18, message: "Min 18" }, max: { value: 100, message: "Max 100" }, validate: (v) => Number.isInteger(v) || "Whole number" })} />
        </Field>
        <Field label="Max age" error={errors.ageMax?.message}>
          <input type="number" min={18} max={100} className={inputCls}
            {...register("ageMax", { valueAsNumber: true, required: "Required", min: { value: 18, message: "Min 18" }, max: { value: 100, message: "Max 100" },
              validate: { int: (v) => Number.isInteger(v) || "Whole number", order: (v, all) => v >= all.ageMin || "Must be ≥ min age" } })} />
        </Field>
      </div>

      {[["preferredGoals", "Goals you want in a buddy", GOALS], ["preferredExperience", "Experience level", EXPERIENCE], ["preferredWorkoutTypes", "Workout styles", WORKOUTS]].map(([name, label, opts]) => (
        <Controller key={name} name={name} control={control}
          render={({ field }) => (
            <Group label={label} hint="Leave empty for no preference"><ChipGroup multiple options={opts} value={field.value} onChange={field.onChange} /></Group>
          )} />
      ))}
    </div>
  );
}
