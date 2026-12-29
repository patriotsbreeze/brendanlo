import { NotFound } from "../../_components/NotFound";

/* Without this, notFound() shows Next's own, which goes black in dark mode under
 * the home stylesheet's black headings. */

export default function PageNotFound() {
  return (
    <>
      <title>404: This page could not be found.</title>
      <NotFound />
    </>
  );
}
