import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { ImagePlus } from "lucide-react";
import { useSelector } from "react-redux";
import { useCreatePostMutation } from "@/app/api";
import { toJpegBlob } from "@/lib/image";
import { errMsg } from "@/lib/utils";
import Button from "@/components/ui/Button";
import { inputCls } from "@/components/ui/Field";
import Modal from "@/components/ui/Modal";
import { VisibilityPicker } from "@/components/profile/PostsGrid";

/** "New post" button + dialog (photo, caption, who can see it). */
export default function PostComposer({ onPosted }) {
  const userId = useSelector((s) => s.auth.user?.id);
  const [createPost, { isLoading }] = useCreatePostMutation();
  const [draft, setDraft] = useState(null);
  const [caption, setCaption] = useState("");
  const [visibility, setVisibility] = useState("public");
  const fileRef = useRef(null);

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image");
    try {
      const blob = await toJpegBlob(file, { maxEdge: 1600, quality: 0.85 });
      setDraft({ blob, url: URL.createObjectURL(blob) });
    } catch (err) { toast.error(errMsg(err, "Could not read that image")); }
  };

  const close = () => { if (draft) URL.revokeObjectURL(draft.url); setDraft(null); setCaption(""); setVisibility("public"); };

  const publish = async () => {
    try {
      const file = new File([draft.blob], "post.jpg", { type: "image/jpeg" });
      await createPost({ file, caption: caption.trim(), visibility, userId }).unwrap();
      toast.success(visibility === "public" ? "Posted for everyone" : "Posted for your connections");
      close();
      onPosted?.();
    } catch (e) { toast.error(errMsg(e, "Could not post")); }
  };

  return (
    <>
      <Button size="sm" onClick={() => fileRef.current?.click()}><ImagePlus className="size-4" />New post</Button>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPick} />

      <Modal open={Boolean(draft)} onClose={close} title="New post">
        {draft && (
          <div className="space-y-4">
            <img src={draft.url} alt="Preview" className="max-h-72 w-full rounded-2xl object-cover" />
            <textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} rows={3} placeholder="Write a caption (optional)" className={inputCls} aria-label="Caption" />
            <div>
              <p className="mb-2 text-sm font-semibold">Who can see this?</p>
              <VisibilityPicker value={visibility} onChange={setVisibility} />
            </div>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={close}>Cancel</Button><Button loading={isLoading} onClick={publish}>Post</Button></div>
          </div>
        )}
      </Modal>
    </>
  );
}