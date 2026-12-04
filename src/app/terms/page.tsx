import React from "react";
import Navbar from "@/components/Navbar";
import { DeveloperFooter as Footer } from "@/components/Footer";

export const metadata = {
  title: "Terms of Use — Ismael Silva",
  description: "Terms of use for Veni Bible Study.",
};

const CONTACT_EMAIL = "ministry@ismaelsilva.org";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar />
      <main className="flex-grow">
        <section
          style={{
            maxWidth: "800px",
            margin: "0 auto",
            padding: "64px 24px 80px",
            color: "#3a4a5a",
            fontFamily: "'Georgia', serif",
            lineHeight: 1.8,
            fontSize: "17px",
          }}
        >
          <h1
            style={{ fontSize: "32px", fontWeight: 800, marginBottom: "16px" }}
          >
            Terms of Use
          </h1>
          <p
            style={{
              padding: "12px 16px",
              border: "1px dashed #b8860b",
              fontSize: "15px",
              marginBottom: "32px",
            }}
          >
            <strong>Draft for legal review.</strong> This is a short working
            draft, not legal advice, and a full Terms of Use is still to be
            written.
          </p>
          <ul>
            <li>
              You must be 13 or older to create an account, or be a parent or
              guardian creating it for a child.
            </li>
            <li>
              The Bible text in Veni is free to read. Some study features may
              become part of a paid plan; if so, you will be told first.
            </li>
            <li>
              Keep your password private. You are responsible for activity on
              your account.
            </li>
            <li>
              Study notes and commentary are for your personal use. Please do
              not copy or redistribute them.
            </li>
            <li>
              You can delete your account at any time from your Profile page.
            </li>
          </ul>
          <p style={{ marginTop: "24px" }}>Questions: {CONTACT_EMAIL}</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
