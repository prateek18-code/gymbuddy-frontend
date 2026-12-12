import { useEffect } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import {
  useCreatePreferenceMutation, useGetPreferenceQuery, useTogglePreferenceMutation, useUpdatePreferenceMutation,
} from "@/app/api";
import { buildPrefPayload, prefDefaults, prefToForm } from "@/lib/payloads";
import { errMsg } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Field";
import { PageTitle, Spinner } from "@/components/ui/States";
import { PreferenceFields } from "@/components/forms/Fields";

export default function Preferences() {
  const { data: pref, isLoading, error } = useGetPreferenceQuery();
  const [create, { isLoading: creating }] = useCreatePreferenceMutation();
  const [update, { isLoading: updating }] = useUpdatePreferenceMutation();
  const [toggle] = useTogglePreferenceMutation();
  const missing = error?.status === 404;
  const { control, register, watch, reset, handleSubmit, formState: { errors, isDirty } } = useForm({ defaultValues: prefDefaults, mode: "onTouched" });

  useEffect(() => { if (pref) reset(prefToForm(pref)); }, [pref, reset]);

  const onSave = async (v) => {
    try {
      await (missing ? create : update)(buildPrefPayload(v)).unwrap();
      toast.success("Preferences saved. Discover will use them now.");
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (isLoading) return <Spinner />;

  return (
    <>
      <PageTitle title="Preferences" sub="Who should show up in Discover. Matching is mutual: they must fit you, and you must fit them." />

      {!missing && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-3xl border border-line bg-card p-5">
          <div>
            <p className="font-bold">{pref?.isActive ? "Discovery is on" : "Discovery is paused"}</p>
            <p className="text-sm text-muted">{pref?.isActive ? "You appear in others' suggestions and can see theirs." : "You're hidden, and Discover is empty until you turn this back on."}</p>
          </div>
          <Toggle checked={Boolean(pref?.isActive)} label="Discovery active"
            onChange={(v) => toggle(v).unwrap().then(() => toast.success(v ? "Discovery is on" : "Discovery paused")).catch((e) => toast.error(errMsg(e)))} />
        </div>
      )}

      <form onSubmit={handleSubmit(onSave)} noValidate className="rounded-3xl border border-line bg-card p-6">
        <PreferenceFields {...{ control, register, errors, watch }} />
        <div className="mt-8 flex justify-end">
          <Button type="submit" size="lg" loading={creating || updating} disabled={!missing && !isDirty}>{missing ? "Create preferences" : "Save changes"}</Button>
        </div>
      </form>
    </>
  );
}
