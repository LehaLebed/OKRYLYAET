import { CustomerCreationForm } from '../../../../components/customer-workspace';
import { createCustomerAction } from '../actions';

export default function NewCustomerPage() {
  return <CustomerCreationForm action={createCustomerAction} />;
}
