import CenterForm from '../center-form';

export default function EditCenterPage({ params }: { params: { id: string } }) {
  return <CenterForm centerId={params.id} />;
}
