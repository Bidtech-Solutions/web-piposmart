type Props = {
  title: string;
  subtitle?: string;
  /** Tingkat heading semantik; tampilan tetap sama. */
  as?: "h1" | "h2";
  size?: "md" | "lg";
  className?: string;
};

const sizes = {
  md: "text-[28px] sm:text-[35px]",
  lg: "text-[32px] sm:text-[42px]",
};

/** Judul section rata tengah dengan gradien brand; dipakai bersama agar ukuran dan jarak seragam. */
export default function SectionHeading({ title, subtitle, as: Tag = "h2", size = "md", className = "" }: Props) {
  return (
    <div className={`text-center ${className}`}>
      <Tag className={`text-gradient-brand mx-auto w-fit max-w-[760px] font-bold leading-tight ${sizes[size]}`}>{title}</Tag>
      {subtitle && <p className="mx-auto mt-3 max-w-[640px] text-base text-gray-800">{subtitle}</p>}
    </div>
  );
}
