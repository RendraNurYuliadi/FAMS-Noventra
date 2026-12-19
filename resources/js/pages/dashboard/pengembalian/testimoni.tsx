import { Head } from '@/lib/next-compat';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import TestimonialSubmissionModal from '../../../components/dashboard/TestimonialSubmissionModal';

export default function TestimonialSubmission() {
    return (
        <DashboardLayout>
            <Head title="Kirim Testimoni | FAMS" />
            <TestimonialSubmissionModal
                onClose={() => window.location.assign('/dashboard')}
            />
        </DashboardLayout>
    );
}
