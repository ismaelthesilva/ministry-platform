"use client";
import { useActionState, useEffect } from "react";
import { Download } from "lucide-react";
import {
  FAITH_BACKGROUNDS,
  GENDERS,
  HOW_HEARD,
} from "@/features/profile/options";
import {
  deleteAccount,
  updateProfile,
} from "@/app/(veni)/bible/me/profile/actions";
import { clearDevice } from "../libraryStore";
import { account } from "../strings";

type Profile = {
  name: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  country: string | null;
  phone: string | null;
  gender: string | null;
  birthYear: number | null;
  faithBackground: string | null;
  denomination: string | null;
  favBook: string | null;
  favVerse: string | null;
  howHeard: string | null;
  marketingConsent: boolean;
  marketingConsentAt: string | null;
  profileUpdatedAt: string | null;
};

const LABELS: Record<string, string> = {
  christian: "Christian",
  exploring: "Exploring faith",
  "other-faith": "Another faith",
  "no-faith": "No faith",
  "prefer-not-to-say": "Prefer not to say",
  search: "Web search",
  friend: "A friend",
  church: "My church",
  social: "Social media",
  youtube: "YouTube",
  other: "Other",
  female: "Female",
  male: "Male",
};

function Field({
  id,
  label,
  note,
  error,
  children,
}: {
  id: string;
  label: string;
  note?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="veni-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {note && <small>{note}</small>}
      {error && (
        <span role="alert" className="veni-field-error">
          {error}
        </span>
      )}
    </div>
  );
}

function Select({
  id,
  name,
  value,
  options,
}: {
  id: string;
  name: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  return (
    <select id={id} name={name} defaultValue={value}>
      <option value="">—</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

const opts = (list: readonly string[]) =>
  list.map((v) => ({ value: v, label: LABELS[v] ?? v }));

export function ProfileForm({
  profile,
  countries,
  books,
}: {
  profile: Profile;
  countries: { code: string; name: string }[];
  books: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  const [del, deleteAction, deleting] = useActionState(
    deleteAccount,
    undefined
  );
  const v = (key: keyof Profile) =>
    state?.values?.[key] ?? (profile[key] == null ? "" : String(profile[key]));
  const err = (key: string) => state?.errors?.[key];

  useEffect(() => {
    if (del?.status === "deleted") {
      clearDevice(); // nothing of this account stays on the device
      window.location.assign("/");
    }
  }, [del]);

  return (
    <>
      {/* key: the form remounts with the saved or submitted values */}
      <form
        action={action}
        key={state ? JSON.stringify(state.values) : "initial"}
      >
        <fieldset>
          <legend>About you</legend>
          <Field id="name" label="Name" error={err("name")}>
            <input
              id="name"
              name="name"
              required
              maxLength={100}
              defaultValue={v("name")}
              autoComplete="name"
            />
          </Field>
          <Field id="firstName" label="First name" error={err("firstName")}>
            <input
              id="firstName"
              name="firstName"
              maxLength={60}
              defaultValue={v("firstName")}
              autoComplete="given-name"
            />
          </Field>
          <Field id="lastName" label="Last name" error={err("lastName")}>
            <input
              id="lastName"
              name="lastName"
              maxLength={60}
              defaultValue={v("lastName")}
              autoComplete="family-name"
            />
          </Field>
          <Field id="country" label="Country" error={err("country")}>
            <Select
              id="country"
              name="country"
              value={v("country")}
              options={countries.map((c) => ({ value: c.code, label: c.name }))}
            />
          </Field>
          <Field id="birthYear" label="Year of birth" error={err("birthYear")}>
            <input
              id="birthYear"
              name="birthYear"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              defaultValue={v("birthYear")}
            />
          </Field>
          <Field id="gender" label="Gender" error={err("gender")}>
            <Select
              id="gender"
              name="gender"
              value={v("gender")}
              options={opts(GENDERS)}
            />
          </Field>
          <Field
            id="phone"
            label="Phone"
            note={account.phoneNote}
            error={err("phone")}
          >
            <input
              id="phone"
              name="phone"
              type="tel"
              placeholder="+64 21 123 4567"
              defaultValue={v("phone")}
              autoComplete="tel"
            />
          </Field>
        </fieldset>

        <fieldset>
          <legend>Your faith</legend>
          <Field
            id="faithBackground"
            label="Faith background"
            note={account.sensitiveNote}
            error={err("faithBackground")}
          >
            <Select
              id="faithBackground"
              name="faithBackground"
              value={v("faithBackground")}
              options={opts(FAITH_BACKGROUNDS)}
            />
          </Field>
          <Field
            id="denomination"
            label="Denomination or church tradition"
            note={account.sensitiveNote}
            error={err("denomination")}
          >
            <input
              id="denomination"
              name="denomination"
              maxLength={80}
              defaultValue={v("denomination")}
            />
          </Field>
          <Field id="favBook" label="Favorite book" error={err("favBook")}>
            <Select
              id="favBook"
              name="favBook"
              value={v("favBook")}
              options={books.map((b) => ({ value: b.id, label: b.name }))}
            />
          </Field>
          <Field id="favVerse" label="Favorite verse" error={err("favVerse")}>
            <input
              id="favVerse"
              name="favVerse"
              placeholder="John 3:16"
              maxLength={60}
              defaultValue={v("favVerse")}
            />
          </Field>
        </fieldset>

        <fieldset>
          <legend>How you found Veni</legend>
          <Field
            id="howHeard"
            label="How did you hear about Veni?"
            error={err("howHeard")}
          >
            <Select
              id="howHeard"
              name="howHeard"
              value={v("howHeard")}
              options={opts(HOW_HEARD)}
            />
          </Field>
        </fieldset>

        <fieldset>
          <legend>Communication</legend>
          <div className="veni-check">
            <input
              id="marketingConsent"
              name="marketingConsent"
              type="checkbox"
              defaultChecked={
                state?.values
                  ? state.values.marketingConsent === "on"
                  : profile.marketingConsent
              }
            />
            <label htmlFor="marketingConsent">{account.marketingConsent}</label>
          </div>
        </fieldset>

        {err("form") && (
          <p role="alert" className="veni-field-error">
            {err("form")}
          </p>
        )}
        <div>
          <button className="veni-button" disabled={pending}>
            {pending ? account.saving : account.save}
          </button>{" "}
          {state?.status === "saved" && (
            <span role="status" className="veni-muted">
              {account.saved}
            </span>
          )}
        </div>
      </form>

      <fieldset className="veni-profile-data">
        <legend>Your data</legend>
        <div>
          <a className="veni-button" href="/api/v1/me/export" download>
            <Download size={18} aria-hidden /> {account.exportData}
          </a>
          <p className="veni-muted">{account.exportNote}</p>
        </div>
        <form action={deleteAction}>
          <h2 className="veni-eyebrow">{account.deleteTitle}</h2>
          <p className="veni-muted">{account.deleteNote}</p>
          <Field
            id="confirmEmail"
            label="Your email"
            error={del?.status === "error" ? del.error : undefined}
          >
            <input
              id="confirmEmail"
              name="confirmEmail"
              type="email"
              autoComplete="off"
              placeholder={profile.email ?? ""}
              required
            />
          </Field>
          <button className="veni-button" disabled={deleting}>
            {account.deleteButton}
          </button>
        </form>
      </fieldset>
    </>
  );
}
