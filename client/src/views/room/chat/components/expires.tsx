import { ClockIcon } from 'lucide-react';

const Expires = ({ count }: { count: number }) => {
  return (
    <div className='flex items-center gap-4'>
      <ClockIcon size={14} className='text-gray-600' />
      <span className='text-xs text-gray-600'>{count}s</span>
    </div>
  );
};

export default Expires;
