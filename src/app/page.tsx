import Header from "@/components/Header";
import BookHero from "@/components/BookHero";
import Story from "@/components/Story";
import Templates from "@/components/Templates";
import Styles from "@/components/Styles";
import ComingSoon from "@/components/ComingSoon";
import Waitlist from "@/components/Waitlist";

export default function Home() {
  return (
    <main>
      <Header />
      <BookHero />
      <Story />
      <Templates />
      <Styles />
      <ComingSoon />
      <Waitlist />
      <footer className="px-6 pb-10 text-center text-sm opacity-60">© 2026 Sojournal · made with glue and love</footer>
    </main>
  );
}
