import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { common, createLowlight } from "lowlight";
import { ImagePicker } from "./media";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { useState } from "react";
import { message, upload } from "./client";
const lowlight = createLowlight(common);
export function Upload({
  pdf = false,
  folder = "gallery",
  onFile,
}: {
  pdf?: boolean;
  folder?: string;
  onFile: (s: string) => void;
}) {
  const [busy, set] = useState(false);
  async function send(f?: File) {
    if (!f) return;
    set(true);
    try {
      if (
        pdf
          ? f.type !== "application/pdf"
          : !["image/jpeg", "image/png", "image/webp"].includes(f.type)
      )
        throw Error("ชนิดไฟล์ไม่ถูกต้อง");
      onFile(await upload(f, folder));
    } catch (e) {
      alert(message(e));
    } finally {
      set(false);
    }
  }
  return (
    <label
      className="upload"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void send(e.dataTransfer.files[0]);
      }}
    >
      {busy ? "กำลังอัปโหลด…" : pdf ? "＋ PDF" : "＋ รูปภาพ"}
      <input
        hidden
        disabled={busy}
        type="file"
        accept={pdf ? "application/pdf" : "image/jpeg,image/png,image/webp"}
        onChange={(e) => {
          void send(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );
}
export function Editor({
  value,
  onChange,
  readOnly = false,
}: {
  readOnly?: boolean;
  value: string;
  onChange: (v: string) => void;
}) {
  const editor = useEditor({
    editable: !readOnly,
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        heading: { levels: [2, 3, 4] },
        link: { openOnClick: false },
      }),
      Image,
      CodeBlockLowlight.configure({ lowlight }),
    ],
    immediatelyRender: false,
    content: value,
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });
  if (!editor) return null;
  if (readOnly) return <EditorContent editor={editor} />;
  return (
    <div className="editor">
      <div className="row">
        <button
          title="ย้อนกลับ"
          onClick={() => editor.chain().focus().undo().run()}
        >
          ↶
        </button>
        <button
          title="ทำซ้ำ"
          onClick={() => editor.chain().focus().redo().run()}
        >
          ↷
        </button>
        <ImagePicker
          pick={(src) => editor.chain().focus().setImage({ src }).run()}
        />
        <button onClick={() => editor.chain().focus().toggleBold().run()}>
          <b>B</b>
        </button>
        <button onClick={() => editor.chain().focus().toggleItalic().run()}>
          <i>I</i>
        </button>
        <button
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          H2
        </button>
        <button onClick={() => editor.chain().focus().toggleBulletList().run()}>
          • List
        </button>
        <button onClick={() => editor.chain().focus().toggleCodeBlock().run()}>
          Code
        </button>
        <button
          onClick={() => {
            const href = prompt(
              "URL",
              editor.getAttributes("link").href || "https://",
            );
            if (href === "") editor.chain().focus().unsetLink().run();
            else if (href && /^https?:\/\//i.test(href))
              editor.chain().focus().setLink({ href }).run();
          }}
        >
          Link
        </button>
        <Upload
          onFile={(src) => editor.chain().focus().setImage({ src }).run()}
        />
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
