import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { adminClient, newEmail, newMember, PDF, publishNote, readCode } from "../support/supabase";

async function signIn(page: Page, email: string) {
  await page.getByLabel("FCCU email").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await page.getByLabel("Sign-in code").fill(await readCode(email));
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function join(page: Page, name: string, email = newEmail()) {
  await page.goto("/");
  await signIn(page, email);
  await page.getByLabel("Display name").fill(name);
  await page.getByLabel("Major").fill("Computer Science");
  await page.getByLabel("Year").selectOption("Junior");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Start using EduMate" }).click();
  await expect(page.getByRole("heading", { name: "Notes", exact: true })).toBeVisible();
  return email;
}

const mainLink = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Main" }).filter({ visible: true }).getByRole("link", { name });

const noSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

test("visitors only see the sign-in page, and outside emails are refused", async ({ page }) => {
  await page.goto("/courses");
  await expect(page).toHaveURL(/\/login\?next=%2Fcourses/);
  await page.getByLabel("FCCU email").fill("someone@gmail.com");
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("@formanite.fccollege.edu.pk");
});

test("a wrong code is refused and the right one still works", async ({ page }) => {
  const email = newEmail();
  await page.goto("/login");
  await page.getByLabel("FCCU email").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  const code = await readCode(email);
  await page.getByLabel("Sign-in code").fill(code === "123456" ? "654321" : "123456");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("wrong or has expired");
  await page.getByLabel("Sign-in code").fill(code);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Set up your profile" })).toBeVisible();
});

test("a student shares notes and a classmate finds, downloads, rates and reports them", async ({ page, browser }) => {
  test.setTimeout(60_000);
  const title = `Linear models ${Date.now()}`;
  const email = await join(page, "Hira Sample");

  await mainLink(page, "Upload").click();
  await page.getByTestId("file").setInputFiles({ name: "chapter 5.pdf", mimeType: "application/pdf", buffer: PDF });
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Department").selectOption("Mathematics");
  await page.getByLabel("Course").selectOption({ label: "MATH 109: Quantitative Reasoning I (Advanced)" });
  await page.getByLabel("Type").selectOption("Notes");
  await page.getByLabel("Tags").fill("Midterm, #formulas, midterm");
  await page.getByRole("checkbox").check();
  await noSidewaysScroll(page);
  await page.getByRole("button", { name: "Share notes" }).click();
  await expect(page.getByText("Your notes are live")).toBeVisible();
  await expect(page.getByText("Rate these notes")).toHaveCount(0);
  const noteUrl = new URL(page.url()).pathname;

  const context = await browser.newContext(test.info().project.use);
  const classmate = await context.newPage();
  await join(classmate, "Omar Sample");
  await classmate.getByRole("searchbox").fill(`math109 ${title.toUpperCase()}`);
  await classmate.getByRole("button", { name: "Search" }).click();
  await expect(classmate.getByText("1 note found.")).toBeVisible();
  await classmate.getByRole("link", { name: title }).click();
  await expect(classmate.getByText("Hira Sample", { exact: false }).first()).toBeVisible();
  expect(await classmate.content()).not.toContain(email.split("@")[0]);
  await noSidewaysScroll(classmate);

  const downloading = classmate.waitForEvent("download");
  await classmate.getByRole("link", { name: "Download" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("chapter 5.pdf");
  expect((await readFile(await download.path())).equals(PDF)).toBe(true);

  await classmate.getByRole("button", { name: "4 stars" }).click();
  await expect(classmate.getByText("Rating saved.")).toBeVisible();
  await classmate.reload();
  await expect(classmate.getByText("4.0 (1)")).toBeVisible();
  await expect(classmate.getByRole("button", { name: "4 stars" })).toHaveAttribute("aria-pressed", "true");

  await classmate.getByText("Report a problem").click();
  await classmate.getByLabel("What is wrong?").selectOption("Wrong course");
  await classmate.getByRole("button", { name: "Send report" }).click();
  await expect(classmate.getByText("An admin will review this note.")).toBeVisible();

  await page.goto(noteUrl);
  await page.getByRole("button", { name: "Delete note" }).click();
  await page.getByRole("button", { name: "Yes, continue" }).click();
  await expect(page.getByText("You have not shared any notes")).toBeVisible();
  await classmate.goto(noteUrl);
  await expect(classmate.getByText("We could not find that page")).toBeVisible();
  await context.close();
});

test("a renamed program is refused", async ({ page }) => {
  await join(page, "Zainab Sample");
  await mainLink(page, "Upload").click();
  await page.getByTestId("file").setInputFiles({ name: "tool.exe", mimeType: "application/octet-stream", buffer: Buffer.from("MZ") });
  await expect(page.getByRole("main").getByRole("alert")).toContainText("not allowed");
  await page.getByTestId("file").setInputFiles({ name: "tool.pdf", mimeType: "application/pdf", buffer: Buffer.from("MZ program") });
  await page.getByLabel("Title").fill("Not really notes");
  await page.getByLabel("Department").selectOption({ index: 1 });
  await page.getByLabel("Course").selectOption({ index: 1 });
  await page.getByLabel("Type").selectOption("Notes");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Share notes" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("does not look like a real PDF");
  await expect(page.getByLabel("Title")).toHaveValue("Not really notes");
});

test("profile changes are saved and roll numbers are refused as names", async ({ page }) => {
  await join(page, "Daniyal Sample");
  await mainLink(page, "Profile").click();
  await page.getByLabel("Display name").fill("261039078");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("not your roll number");
  await page.getByLabel("Display name").fill("Daniyal M.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Display name")).toHaveValue("Daniyal M.");
  await page.getByRole("button", { name: "Sign out" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/login/);
});

test("an admin removes a reported note, and students cannot open the admin page", async ({ page }) => {
  const [author, reporter] = await Promise.all([newMember("Author"), newMember("Reporter")]);
  const note = await publishNote(author, `Reported ${Date.now()}`);
  const report = await reporter.client.from("reports").insert({ note_id: note.id, reason: "exam_leak", details: "Sent today." });
  expect(report.error).toBeNull();

  const email = await join(page, "Moderator");
  await page.goto("/admin");
  await expect(page.getByText("We could not find that page")).toBeVisible();

  const { data } = await adminClient().auth.admin.listUsers({ perPage: 1000 });
  const id = data.users.find((user) => user.email === email)!.id;
  await adminClient().from("profiles").update({ role: "admin" }).eq("id", id);
  await page.goto("/admin");
  const card = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: /Reported/ }) }).filter({ hasText: "Sent today." }).first();
  await expect(card).toContainText("Leaked exam or answers");
  const title = await card.getByRole("heading").innerText();
  await card.getByRole("button", { name: "Remove note" }).click();
  await card.getByRole("button", { name: "Yes, continue" }).click();
  await expect(page.getByRole("link", { name: title })).toHaveCount(0);
});

test("courses can be found by search, by department, and by either code when cross-listed", async ({ page }) => {
  await join(page, "Course Finder");
  await mainLink(page, "Courses").click();
  await page.getByLabel("Search courses").fill("geog314");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("1 course found.")).toBeVisible();
  await page.goto("/courses?department=GEOG");
  await noSidewaysScroll(page);
  await page.getByRole("link", { name: "ENVR 314 / GEOG 314" }).click();
  await expect(page.getByRole("heading", { name: "ENVR 314 / GEOG 314: Hydrosphere Resources" })).toBeVisible();
  await page.goto("/courses/geog-314");
  await expect(page.getByRole("heading", { name: "Hydrosphere Resources" })).toBeVisible();
  await page.getByRole("link", { name: "Upload for this course" }).click();
  await expect(page.getByLabel("Course").locator("option:checked")).toHaveText("ENVR 314 / GEOG 314: Hydrosphere Resources");
});
