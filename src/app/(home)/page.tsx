import { Words } from "./_components/Words";
import { home } from "./_lib/home";

/** See _lib/home.ts. */
export const revalidate = 3600;

export default async function Page() {
  return (
    <Words page={await home()}>
      {/* Written out so scrapers get the decoy string and humans get a working
        * mailto. This is the only place the address appears. */}
      <p className="footer">
        say hi &mdash;{" "}
        <a href="mailto:brendanlo@uchicago.edu">
          brendanlo [at] uchicago [dot] edu
        </a>
      </p>
    </Words>
  );
}
