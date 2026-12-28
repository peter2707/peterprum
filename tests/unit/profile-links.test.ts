import { expect, it } from "vitest";
import { emptyContent } from "@/content/public";
import { githubProfile } from "@/lib/content/profile-links";

const withLinks = (...urls: string[]) => ({ ...emptyContent.profile, socials: urls.map(url => ({ label: "Link", url })) });

it("uses the GitHub link from the admin workspace when there is one", () => {
  expect(githubProfile(withLinks("https://www.linkedin.com/in/someone", "https://github.com/someone"))).toBe("https://github.com/someone");
});
it("falls back to the owner's profile, and ignores look-alike addresses", () => {
  expect(githubProfile(withLinks())).toBe("https://github.com/peter2707");
  expect(githubProfile(withLinks("https://github.com.example.org/someone"))).toBe("https://github.com/peter2707");
});
