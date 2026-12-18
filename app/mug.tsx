import Image from "next/image";

export default function Mug({ id }: { id: number }) {
  return (
    <Image
      src={`/mug-${id}.webp`}
      alt=""
      width={400}
      height={400}
      unoptimized
    />
  );
}
