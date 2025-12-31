
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrivacyPolicyPage() {
  return (
    <div className="container mx-auto max-w-3xl py-12 px-4">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-3xl">Privacy Policy for Ziiic Study AI</CardTitle>
        </CardHeader>
        <CardContent className="prose prose-sm max-w-none dark:prose-invert">
          <p>
            <strong>Last Updated:</strong> {new Date().toLocaleDateString()}
          </p>

          <h2>1. Introduction</h2>
          <p>
            Welcome to Ziiic Study AI (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;). We are committed to
            protecting your privacy. This Privacy Policy explains how your
            personal information is collected, used, and disclosed by Ziiic
            Study AI.
          </p>
          
          <h2>2. Information We Collect</h2>
          <p>
            We may collect information that you provide directly to us, such as when
            you create an account, upload study materials, or communicate with us.
            This may include:
          </p>
          <ul>
            <li>Account Information: Your name, email address, and password.</li>
            <li>User Content: Study materials, notes, PDFs, images, and other content you upload or generate.</li>
          </ul>

          <h2>3. How We Use Your Information</h2>
          <p>
            We use the information we collect to operate, maintain, and provide
            you with the features and functionality of the Ziiic Study AI application.
          </p>

          <h2>4. Data Storage</h2>
            <p>Your data, including account information and user content, is stored securely using Firebase services (Authentication, Firestore, and Storage).</p>

          <h2>5. Sharing of Your Information</h2>
          <p>
            We do not share your personal information with third parties except as
            described in this Privacy Policy.
          </p>

          <h2>6. Your Choices</h2>
          <p>
            You may update or correct your account information at any time by
            logging into your account.
          </p>

          <h2>7. Contact Us</h2>
          <p>
            If you have any questions about this Privacy Policy, please contact us at [Your Contact Email].
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
