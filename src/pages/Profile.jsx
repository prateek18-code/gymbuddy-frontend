import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Camera, Trash2 } from "lucide-react";
import {
  useDeletePhotoMutation, useGetMyProfileQuery, useUpdateGymVisibilityMutation, useUpdateProfileMutation, useUploadPhotoMutation,
} from "@/app/api";
import { buildProfilePayload, profileDefaults, profileToForm } from "@/lib/payloads";
import { errMsg } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Field";
import { PageTitle, Spinner } from "@/components/ui/States";
import { AboutFields, CityField, LocationField, TrainingFields } from "@/components/forms/Fields";
import PostsGrid from "@/components/profile/PostsGrid";

const MAX = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function Profile() {
  const user = useSelector((s) => s.auth.user);
  const { data: profile, isLoading } = useGetMyProfileQuery();
  const [update, { isLoading: saving }] = useUpdateProfileMutation();
  const [upload, { isLoading: uploading }] = useUploadPhotoMutation();
  const [removePhoto, { isLoading: removing }] = useDeletePhotoMutation();
  const [setVisibility] = useUpdateGymVisibilityMutation();
  const fileRef = useRef(null);
  const form = useForm({ defaultValues: profileDefaults, mode: "onTouched" });
  const { control, register, watch, reset, handleSubmit, setValue, getValues, formState: { errors, isDirty } } = form;

  useEffect(() => { if (profile) reset(profileToForm(profile)); }, [profile, reset]);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!TYPES.includes(file.type)) return toast.error("Use a JPEG, PNG or WebP image");
    if (file.size > MAX) return toast.error("Image must be under 5 MB");
    try { await upload(file).unwrap(); toast.success("Photo updated"); } catch (err) { toast.error(errMsg(err, "Upload failed")); }
  };

  const onSave = async (values) => {
    try { await update(buildProfilePayload(values)).unwrap(); toast.success("Profile saved"); }
    catch (e) { toast.error(errMsg(e)); }
  };

  const gymOn = profile?.gym?.isCurrentlyGoingToGym && profile?.gym?.gymName;

  if (isLoading || !profile) return <Spinner />;

  return (
    <>
      <PageTitle title="Your profile" sub="This is what people see in their suggestions."
        right={<Button to="/preferences" variant="outline" size="sm">Edit who you see</Button>} />

      <section className="mb-8 flex flex-wrap items-center gap-6 rounded-3xl border border-line bg-card p-6">
        <div className="relative">
          <Avatar name={user?.name ?? "You"} src={profile.profilePhoto} className="size-28 text-3xl" />
          <button onClick={() => fileRef.current?.click()} aria-label="Change photo" disabled={uploading}
            className="absolute -bottom-1 -right-1 grid size-10 place-items-center rounded-full border-4 border-card bg-accent text-accent-ink transition hover:scale-105 disabled:opacity-60"><Camera className="size-4.5" /></button>
          <input ref={fileRef} type="file" accept={TYPES.join(",")} className="hidden" onChange={onFile} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="display-tight truncate text-2xl font-extrabold">{user?.name}</h2>
          <p className="truncate text-sm text-muted">{user?.email}</p>
          {profile.profilePhoto && (
            <Button variant="ghost" size="sm" loading={removing} className="-ml-3 mt-2 text-rose"
              onClick={() => removePhoto().unwrap().then(() => toast.success("Photo removed")).catch((e) => toast.error(errMsg(e)))}>
              <Trash2 className="size-4" />Remove photo
            </Button>
          )}
        </div>
        <div className="flex w-full items-center justify-between gap-4 rounded-2xl bg-card2 p-4 sm:w-auto sm:min-w-72">
          <div><p className="text-sm font-semibold">Show my gym name</p><p className="text-xs text-muted">{gymOn ? "Visible to your suggestions" : "Add a gym below to enable"}</p></div>
          <Toggle checked={Boolean(profile.gym?.showGymName)} label="Show gym name"
            onChange={(v) => gymOn ? setVisibility({ showGymName: v }).unwrap().catch((e) => toast.error(errMsg(e))) : toast("Add your gym name first", { icon: "ℹ️" })} />
        </div>
      </section>

      <section className="mb-8 flex items-center justify-between gap-4 rounded-3xl border border-line bg-card p-5">
        <div>
          <p className="font-bold">Visible to others</p>
          <p className="text-sm text-muted">{profile.isVisible === false
            ? "You're hidden: not in suggestions, your city list or public profile views (buddies can still see you)."
            : "People nearby can find you in suggestions and the city list."}</p>
        </div>
        <Toggle checked={profile.isVisible !== false} label="Visible to others"
          onChange={(v) => update({ isVisible: v }).unwrap().then(() => toast.success(v ? "You're visible again" : "You're hidden now")).catch((e) => toast.error(errMsg(e)))} />
      </section>

      <form onSubmit={handleSubmit(onSave)} className="grid gap-8 lg:grid-cols-2" noValidate>
        <section className="space-y-5 rounded-3xl border border-line bg-card p-6"><h3 className="display-tight text-lg font-bold">About you</h3><AboutFields {...{ control, register, errors }} /></section>
        <section className="space-y-5 rounded-3xl border border-line bg-card p-6"><h3 className="display-tight text-lg font-bold">Training</h3><TrainingFields {...{ control, register, errors, watch }} /></section>
        <section className="space-y-6 rounded-3xl border border-line bg-card p-6 lg:col-span-2"><LocationField {...{ control, setValue, getValues }} /><CityField control={control} /></section>
        <div className="sticky bottom-20 z-10 flex items-center justify-end gap-3 lg:col-span-2 lg:bottom-6">
          {isDirty && <Button type="button" variant="outline" onClick={() => reset(profileToForm(profile))}>Discard</Button>}
          <Button type="submit" size="lg" loading={saving} disabled={!isDirty}>Save changes</Button>
        </div>
      </form>
      <div className="mt-12 rounded-3xl border border-line bg-card p-6">
        <PostsGrid userId={profile.userId} editable />
        <p className="mt-4 text-xs text-muted">Posts are visible on your public profile. <Link to={`/u/${profile.userId}`} className="font-semibold text-accent hover:underline">See how others view you</Link></p>
      </div>
      <p className="mt-6 text-center text-xs text-muted">Need to change your password or delete your account? Go to <Link to="/settings" className="font-semibold text-accent hover:underline">Settings</Link>.</p>
    </>
  );
}
