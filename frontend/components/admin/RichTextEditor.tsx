"use client";

import ImageExt from "@tiptap/extension-image";
import LinkExt from "@tiptap/extension-link";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";
import {
  Bold,
  ChevronDown,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Plus,
  Quote,
  Redo2,
  Undo2,
  Upload,
} from "lucide-react";

import { adminApi, type AdminMedia } from "@/lib/adminClient";
import MediaPickerModal from "./MediaPickerModal";

type Props = {
  value: string;
  onChange: (html: string) => void;
  /** Render slot kanvas di atas konten TipTap (mis. cover inline + judul inline + metadata). */
  headerSlot?: React.ReactNode;
};

function currentBlockLabel(editor: Editor) {
  if (editor.isActive("heading", { level: 2 })) return "Heading 2";
  if (editor.isActive("heading", { level: 3 })) return "Heading 3";
  return "Paragraf";
}

export default function RichTextEditor({ value, onChange, headerSlot }: Props) {
  const [mediaOpen, setMediaOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [recentMedia, setRecentMedia] = useState<AdminMedia[]>([]);
  const [quickUploading, setQuickUploading] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [blockMenuOpen, setBlockMenuOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
      }),
      ImageExt.configure({
        HTMLAttributes: { class: "rounded-xl my-4 max-w-full h-auto" },
      }),
      LinkExt.configure({
        openOnClick: false,
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      }),
    ],
    content: value,
    immediatelyRender: false,
    onUpdate({ editor: ed }) {
      onChange(ed.getHTML());
    },
    editorProps: {
      attributes: {
        class: "tiptap-content min-h-[260px] px-4 py-3.5 outline-none text-[15px] leading-relaxed text-gray-800",
      },
    },
  });

  // Muat 3 gambar terbaru saat popover Sisipkan Gambar dibuka.
  useEffect(() => {
    if (!popoverOpen) return;
    let active = true;
    adminApi
      .listMedia(1, 9)
      .then((res) => {
        if (active) setRecentMedia(res.data.filter((m) => m.content_type.startsWith("image/")).slice(0, 3));
      })
      .catch(() => {});

    const onDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => {
      active = false;
      document.removeEventListener("mousedown", onDown);
    };
  }, [popoverOpen]);

  async function handleQuickUpload(files: FileList | null) {
    const file = files?.[0];
    if (!file || !editor) return;
    setQuickUploading(true);
    try {
      const uploaded = await adminApi.uploadMedia(file);
      editor.chain().focus().setImage({ src: uploaded.url, alt: uploaded.file_name }).run();
      setPopoverOpen(false);
    } finally {
      setQuickUploading(false);
    }
  }

  if (!editor) {
    return (
      <div className="min-h-[420px] rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-400">
        Memuat editor visual...
      </div>
    );
  }

  const iconBtn = (active: boolean) =>
    `cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
      active ? "bg-[#fdecec] text-brand" : "text-gray-700 hover:bg-gray-100"
    }`;

  function openLinkPrompt() {
    const existing = editor?.getAttributes("link").href as string | undefined;
    setLinkUrl(existing ?? "https://");
    setLinkModalOpen(true);
  }

  function applyLink() {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor?.chain().focus().unsetLink().run();
    } else if (/^(https?:\/\/|mailto:|\/)/i.test(trimmed)) {
      editor?.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
    }
    setLinkModalOpen(false);
  }

  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
      {/* Toolbar terpadu di bagian atas kanvas */}
      <div className="flex flex-wrap items-center gap-1 border-b border-gray-200/80 px-3 py-2.5">
        <select
          aria-label="Gaya blok teks"
          value={currentBlockLabel(editor)}
          onChange={(e) => {
            const v = e.target.value;
            if (v === "Heading 2") editor.chain().focus().setHeading({ level: 2 }).run();
            else if (v === "Heading 3") editor.chain().focus().setHeading({ level: 3 }).run();
            else editor.chain().focus().setParagraph().run();
          }}
          className="cursor-pointer rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-700 outline-none focus:border-brand"
        >
          <option value="Paragraf">Paragraf</option>
          <option value="Heading 2">Heading 2</option>
          <option value="Heading 3">Heading 3</option>
        </select>

        <span className="mx-1 h-4 w-px bg-gray-200" aria-hidden="true" />

        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={iconBtn(editor.isActive("bold"))} title="Tebal" aria-label="Tebal">
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={iconBtn(editor.isActive("italic"))} title="Miring" aria-label="Miring">
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={iconBtn(editor.isActive("heading", { level: 2 }))}>
          H2
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} className={iconBtn(editor.isActive("heading", { level: 3 }))}>
          H3
        </button>

        <span className="mx-1 h-4 w-px bg-gray-200" aria-hidden="true" />

        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={iconBtn(editor.isActive("bulletList"))} title="Daftar poin" aria-label="Daftar poin">
          <List className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={iconBtn(editor.isActive("orderedList"))} title="Daftar bernomor" aria-label="Daftar bernomor">
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleBlockquote().run()} className={iconBtn(editor.isActive("blockquote"))} title="Kutipan" aria-label="Kutipan">
          <Quote className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={openLinkPrompt} className={iconBtn(editor.isActive("link"))} title="Tautan" aria-label="Tautan">
          <Link2 className="h-3.5 w-3.5" />
        </button>

        {/* Tombol + Popover Sisipkan Gambar */}
        <div ref={popoverRef} className="relative">
          <button
            type="button"
            onClick={() => setPopoverOpen((o) => !o)}
            className={`${iconBtn(popoverOpen)} inline-flex items-center gap-1`}
            title="Sisipkan gambar"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Gambar</span>
            <ChevronDown className="h-3 w-3" />
          </button>

          {popoverOpen && (
            <div className="absolute left-0 top-full z-30 mt-2 w-[260px] rounded-xl border border-gray-200 bg-white p-3.5 shadow-xl">
              <div className="text-xs font-bold text-gray-900">Sisipkan gambar</div>
              {recentMedia.length > 0 ? (
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {recentMedia.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        editor.chain().focus().setImage({ src: m.url, alt: m.file_name }).run();
                        setPopoverOpen(false);
                      }}
                      className="aspect-square overflow-hidden rounded-lg border border-gray-200 bg-gray-100 transition hover:ring-2 hover:ring-brand"
                      title={m.file_name}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.url} alt={m.file_name} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-gray-500">Upload gambar baru atau buka galeri media.</p>
              )}
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <label className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-gray-200 px-2 py-1.5 font-medium text-gray-700 hover:bg-gray-50">
                  <Upload className="h-3 w-3" />
                  {quickUploading ? "Mengunggah..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={quickUploading}
                    onChange={(e) => void handleQuickUpload(e.target.files)}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPopoverOpen(false);
                    setMediaOpen(true);
                  }}
                  className="cursor-pointer rounded-lg border border-gray-200 px-2 py-1.5 font-medium text-gray-700 hover:bg-gray-50"
                >
                  Galeri Media
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-35"
            title="Urungkan"
            aria-label="Urungkan"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-35"
            title="Ulangi"
            aria-label="Ulangi"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {linkModalOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-amber-50/70 px-4 py-2 text-xs">
          <label htmlFor="tiptap-link-url" className="font-medium text-gray-700">
            URL Tautan:
          </label>
          <input
            id="tiptap-link-url"
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://piposmart.com/..."
            className="min-w-[200px] flex-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs text-gray-900 outline-none focus:border-brand"
          />
          <button type="button" onClick={applyLink} className="cursor-pointer rounded-md bg-brand px-3 py-1 font-semibold text-white hover:bg-brand-dark">
            Terapkan
          </button>
          <button
            type="button"
            onClick={() => {
              editor.chain().focus().unsetLink().run();
              setLinkModalOpen(false);
            }}
            className="cursor-pointer rounded-md border border-gray-300 bg-white px-2.5 py-1 font-medium text-gray-700 hover:bg-gray-100"
          >
            Hapus
          </button>
          <button type="button" onClick={() => setLinkModalOpen(false)} className="cursor-pointer px-1.5 text-gray-500 hover:text-gray-800">
            Batal
          </button>
        </div>
      )}

      {/* Kanvas Artikel Visual */}
      <div className="p-5 sm:p-6">
        {headerSlot}

        <div className="mt-4 rounded-xl border border-gray-200/90 bg-white transition focus-within:border-brand/50 focus-within:ring-2 focus-within:ring-brand/10">
          <EditorContent editor={editor} />
        </div>

        {/* Tombol + Tambahkan blok cepat */}
        <div className="relative mt-4">
          <button
            type="button"
            onClick={() => setBlockMenuOpen((v) => !v)}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-300 py-2.5 text-xs font-medium text-gray-500 transition hover:border-brand hover:text-brand"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambahkan blok (subjudul, gambar, kutipan, daftar)
          </button>
          {blockMenuOpen && (
            <div className="mt-2 flex flex-wrap justify-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  editor.chain().focus("end").insertContent("<h2>Subjudul baru</h2><p></p>").run();
                  setBlockMenuOpen(false);
                }}
                className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-medium text-gray-700 hover:border-brand hover:text-brand"
              >
                + Subjudul H2
              </button>
              <button
                type="button"
                onClick={() => {
                  setBlockMenuOpen(false);
                  setMediaOpen(true);
                }}
                className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-medium text-gray-700 hover:border-brand hover:text-brand"
              >
                + Gambar
              </button>
              <button
                type="button"
                onClick={() => {
                  editor.chain().focus("end").toggleBulletList().run();
                  setBlockMenuOpen(false);
                }}
                className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-medium text-gray-700 hover:border-brand hover:text-brand"
              >
                + Daftar Poin
              </button>
              <button
                type="button"
                onClick={() => {
                  editor.chain().focus("end").toggleBlockquote().run();
                  setBlockMenuOpen(false);
                }}
                className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-medium text-gray-700 hover:border-brand hover:text-brand"
              >
                + Kutipan
              </button>
            </div>
          )}
        </div>
      </div>

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(url, alt) => {
          editor.chain().focus().setImage({ src: url, alt: alt ?? "" }).run();
        }}
      />
    </div>
  );
}
