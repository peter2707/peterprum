import type { PublicContent } from "@/content/public";

/** The GitHub profile set under Social links in the admin workspace, or the site owner's profile when none is set. */
export function githubProfile(profile: PublicContent["profile"]) {
  return profile.socials.find(link => /^https:\/\/(www\.)?github\.com\//i.test(link.url))?.url || "https://github.com/peter2707";
}
