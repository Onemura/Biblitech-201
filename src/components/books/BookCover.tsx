import { useSingleCover } from "../../hooks/useCovers";
import { deterministicCover } from "../../lib/covers";

interface CoverInput {
  id: string;
  isbn: string;
  title: string;
  author: string;
  genre?: string;
}

export function BookCoverImage({
  book,
  className,
}: {
  book: CoverInput;
  className?: string;
}) {
  const resolved = useSingleCover(book);
  const src = resolved || deterministicCover(book.title, book.author, book.genre);
  return (
    <img
      src={src}
      alt={`Capa do livro ${book.title}`}
      className={className || "aspect-[3/4] w-full rounded-2xl border border-slate-200 object-cover shadow-md dark:border-slate-800"}
      onError={(e) => {
        const img = e.currentTarget as HTMLImageElement;
        if (!img.src.startsWith("data:image/svg")) {
          img.src = deterministicCover(book.title, book.author, book.genre);
        } else {
          img.style.display = "none";
        }
      }}
    />
  );
}
