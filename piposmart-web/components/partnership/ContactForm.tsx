"use client";

import { useState, type FormEvent } from "react";

import type { copy } from "@/lib/copy";
import { inquiriesApi } from "@/lib/api";

type FormCopy = (typeof copy)["partnershipPage"]["contact"]["form"];

export default function ContactForm({ copy }: { copy: FormCopy }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setStatus("error");
      setFeedback(copy.invalidEmail);
      return;
    }

    setStatus("submitting");
    setFeedback("");
    try {
      await inquiriesApi.create({
        source: "partnership",
        name: name.trim(),
        email: trimmedEmail,
        message: message.trim(),
      });
      setStatus("success");
      setFeedback(copy.success);
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
      setFeedback(copy.error);
    }
  }

  const inputClass =
    "mt-1 block w-full border-0 border-b border-[#D8D8D8] bg-white px-2.5 py-2 font-heading text-[15px] text-[#333333] outline-none transition-colors focus:border-[#FF1A44]";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[10px] bg-white px-7 py-10 shadow-[0_0_25px_rgba(164,164,164,0.16)] sm:px-8"
    >
      <div className="space-y-8">
        <div>
          <label htmlFor="partnership-name" className="block font-heading text-[13px] tracking-[0.2px] text-[#444444]">
            {copy.nameLabel}
          </label>
          <input
            id="partnership-name"
            name="name"
            type="text"
            maxLength={120}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="partnership-email" className="block font-heading text-[13px] tracking-[0.2px] text-[#444444]">
            {copy.emailLabel} <span className="text-[#FF1A44]">*</span>
          </label>
          <input
            id="partnership-email"
            name="email"
            type="email"
            required
            maxLength={191}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={status === "error" && !email.trim()}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="partnership-message"
            className="block font-heading text-[13px] tracking-[0.2px] text-[#444444]"
          >
            {copy.messageLabel}
          </label>
          <textarea
            id="partnership-message"
            name="message"
            rows={6}
            maxLength={5000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className={`${inputClass} resize-y`}
          />
        </div>

        <div>
          <button
            type="submit"
            disabled={status === "submitting"}
            className="w-full cursor-pointer bg-[#FF1A44] px-6 py-3 font-heading text-sm font-medium text-white transition-colors hover:bg-[#F20B35] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "submitting" ? copy.submitting : copy.submit}
          </button>

          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className={`mt-4 text-xs leading-relaxed ${
                status === "success" ? "text-[#0f9d8a]" : "text-[#FF1A44]"
              }`}
            >
              {feedback}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
