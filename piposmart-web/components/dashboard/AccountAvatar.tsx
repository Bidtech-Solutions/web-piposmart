"use client";

import Image from "next/image";
import { useCallback, useState, useSyncExternalStore } from "react";

// Karakter yang sama dengan app mobile (customer_man / customer_woman).
// Akun owner/pegawai belum punya kolom gender di API, jadi pilihannya disimpan
// per akun di browser.
export type AvatarGender = "L" | "P";

const KEY_PREFIX = "piposmart_avatar_gender:";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function read(userId: string): AvatarGender {
  try {
    return window.localStorage.getItem(KEY_PREFIX + userId) === "P" ? "P" : "L";
  } catch {
    return "L";
  }
}

export function useAvatarGender(userId: string) {
  const gender = useSyncExternalStore<AvatarGender>(
    subscribe,
    () => read(userId),
    () => "L",
  );

  const setGender = useCallback(
    (next: AvatarGender) => {
      try {
        window.localStorage.setItem(KEY_PREFIX + userId, next);
      } catch {
        // penyimpanan diblokir: pilihan tidak diingat
      }
      listeners.forEach((cb) => cb());
    },
    [userId],
  );

  return [gender, setGender] as const;
}

// Foto profil dari API (sama dengan mobile); karakter dipakai bila belum ada
// foto atau fotonya gagal dimuat.
export default function AccountAvatar({
  gender,
  size,
  photo,
}: {
  gender: AvatarGender;
  size: number;
  photo?: string;
}) {
  const [failed, setFailed] = useState("");

  if (photo && failed !== photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- host foto mengikuti server API
      <img
        src={photo}
        alt=""
        onError={() => setFailed(photo)}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <Image
      src={gender === "P" ? "/images/avatars/customer_woman.webp" : "/images/avatars/customer_man.webp"}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-full"
      style={{ width: size, height: size }}
    />
  );
}
