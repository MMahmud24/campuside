import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">
            Your campus community,<br />built for students
          </h1>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Post gigs, pick up tasks, buy and sell campus items — all verified
            university students, no strangers.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/signup"
              className="bg-white text-blue-700 font-semibold px-8 py-3 rounded-full hover:bg-blue-50 transition-colors"
            >
              Get Started Free
            </Link>
            <Link
              href="/gigs"
              className="border border-white text-white font-semibold px-8 py-3 rounded-full hover:bg-blue-700 transition-colors"
            >
              Browse Gigs
            </Link>
          </div>
          <p className="text-blue-200 text-sm mt-4">
            University email required · Trusted campus community
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">
            Two ways to earn and save
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="border rounded-xl p-6 hover:border-blue-300 transition-colors">
              <div className="text-3xl mb-3">💼</div>
              <h3 className="text-xl font-bold mb-2">Gig Work</h3>
              <p className="text-gray-600 mb-4">
                Post small paid tasks or pick up gigs from fellow students.
                Flexible, cash-based, on your schedule.
              </p>
              <ul className="text-sm text-gray-500 space-y-1">
                <li>✓ Laundry, delivery, tutoring, moving & more</li>
                <li>✓ Set your own price</li>
                <li>✓ Star ratings build your reputation</li>
              </ul>
            </div>
            <div className="border rounded-xl p-6 hover:border-blue-300 transition-colors">
              <div className="text-3xl mb-3">🛍️</div>
              <h3 className="text-xl font-bold mb-2">Marketplace</h3>
              <p className="text-gray-600 mb-4">
                Buy and sell used campus items. Textbooks, electronics,
                furniture — pay in person, no middleman.
              </p>
              <ul className="text-sm text-gray-500 space-y-1">
                <li>✓ No payment processing fees</li>
                <li>✓ Meet on campus safely</li>
                <li>✓ Textbooks, lab gear & more</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 px-4 bg-gray-50 text-center">
        <h2 className="text-2xl font-bold mb-3">Ready to join your campus community?</h2>
        <p className="text-gray-600 mb-6">
          Sign up with your university email to get started.
        </p>
        <Link
          href="/signup"
          className="bg-blue-600 text-white font-semibold px-8 py-3 rounded-full hover:bg-blue-700 transition-colors"
        >
          Create Your Account
        </Link>
      </section>
    </div>
  );
}
