import { OrganizationForm } from "@/components/organization/OrganizationForm";
import { OrganizationHeader } from "@/components/organization/OrganizationHeader";
import Container from "@/components/Container";

export default async function OrganizationPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <Container>
        <OrganizationHeader />
        <OrganizationForm />
      </Container>
    </div>
  );
}
