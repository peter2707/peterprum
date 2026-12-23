# Portfolio content import

The import uses the supplied portfolio descriptions, screenshots and existing résumé highlights. Available repository READMEs, manifests and source layouts informed the architecture notes.

## Running the import

Run `npm run db:seed:portfolio -- --apply` with a local database and Blob credentials. Remote databases additionally require `--production`. The script uploads public WebP assets to Vercel Blob and creates missing records. Existing records with matching identifiers are preserved. A failed project upload or insert triggers cleanup of that project's newly uploaded blobs.

## Content notes

- The C remote-access project is a draft pending owner review. Its repository link is omitted.
- Ten projects include application screenshots. Eight were supplied by the owner and two were captured from local frontend previews. The chatbot preview uses a mocked welcome response. All projects include a labelled conceptual illustration. Dad Jokes and the draft security study still lack application screenshots.
- Repository links are omitted where the supplied URL could not be verified as the corresponding project.
- Education and experience dates use the month supplied in the existing résumé highlights. Certification dates use the first day of the supplied month because the schema stores dates.
- The import fills empty profile copy and replaces the known development introduction. Other profile fields and site settings are preserved. Verify current employment and qualification details in the admin editor before sharing.
