import { CLASS_YEARS } from "@/lib/note-options";

const MAJORS = [
  "Accounting and Finance", "Biology", "Biotechnology", "Business", "Chemistry", "Computer Science", "Economics",
  "Education", "English", "Environmental Sciences", "Geography", "History", "Mass Communication", "Mathematics",
  "Philosophy", "Physics", "Political Science", "Psychology", "Sociology", "Statistics", "Urdu", "Undecided",
];

export type ProfileValues = { display_name: string; major: string; class_year: string };

export function ProfileFields({ values }: { values?: ProfileValues }) {
  return (
    <>
      <div>
        <label htmlFor="display_name" className="label">Display name</label>
        <input
          id="display_name" name="display_name" className="field" required minLength={2} maxLength={50}
          autoComplete="name" defaultValue={values?.display_name} aria-describedby="name-help"
        />
        <p id="name-help" className="mt-1.5 text-sm text-muted">
          Shown next to notes you share. Do not use your roll number or email.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="major" className="label">Major</label>
          <input
            id="major" name="major" className="field" list="majors" required minLength={2} maxLength={80}
            defaultValue={values?.major}
          />
          <datalist id="majors">{MAJORS.map((major) => <option key={major} value={major} />)}</datalist>
        </div>
        <div>
          <label htmlFor="class_year" className="label">Year</label>
          <select id="class_year" name="class_year" className="field" required defaultValue={values?.class_year ?? ""}>
            <option value="" disabled>Select</option>
            {CLASS_YEARS.map((year) => <option key={year}>{year}</option>)}
          </select>
        </div>
      </div>
    </>
  );
}
