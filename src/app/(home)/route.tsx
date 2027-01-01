import { Words } from "./_components/Words";
import { home } from "./_lib/home";
import { About, plain } from "./_lib/plain";

/** Made once and kept: see _lib/home.ts. */
export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET() {
  const page = await home();
  return plain(
    <About title="hi, i'm brendan lo" description={page.description} owner={page} front />,
    <Words page={page}>
      {/* Written out so scrapers get the decoy string and humans get a working
        * mailto. This is the only place the address appears. */}
      <p className="footer">
        say hi &mdash;{" "}
        <a href="mailto:brendanlo@uchicago.edu">
          brendanlo [at] uchicago [dot] edu
        </a>
      </p>
    </Words>,
  );
}
