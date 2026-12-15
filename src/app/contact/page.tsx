import PageHero from "@/components/PageHero";
import ContactForm from "@/components/ContactForm";
import { Mail, MapPin, Phone } from "lucide-react";
import { getSiteSettings } from "@/lib/settings";
export default async function Contact() {
  const settings = await getSiteSettings();
  return (
    <>
      <PageHero
        title="Get In Touch"
        subtitle="Have a project in mind? Reach out and let’s discuss how we can help."
      />
      <section className="section">
        <div className="container grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
          <div>
            <div className="grid gap-5">
              {[
                [MapPin, "Address", settings.location],
                [Phone, "Phone", settings.phone],
                [Mail, "Email", settings.email],
              ].map(([I, t, v]: any) => (
                <div className="flex gap-4" key={t}>
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#147ee8]">
                    <I size={18} />
                  </div>
                  <div>
                    <p className="font-black">{t}</p>
                    <p className="mt-1 text-sm text-slate-500">{v}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8 h-64 rounded-2xl bg-slate-100 p-5 text-sm font-bold text-slate-500">
              Map / office location
            </div>
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
}
