import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import Header from '../Header';

interface Props {
  title: string;
  /** Sibling pages, shown as tabs under the title. */
  links?: readonly (readonly [path: string, label: string])[];
  children: ReactNode;
}

export function SectionLinks({ links }: { links: NonNullable<Props['links']> }) {
  return (
    <div className="flex flex-wrap gap-6 border-b border-gray-200 mb-6">
      {links.map(([path, label]) => (
        <NavLink
          key={path}
          to={path}
          end
          className={({ isActive }) =>
            `py-2 border-b-2 ${isActive ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`
          }
        >
          {label}
        </NavLink>
      ))}
    </div>
  );
}

function ToolPage({ title, links, children }: Props) {
  return (
    <div className="min-h-screen bg-gray-100">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">{title}</h1>
        {links && <SectionLinks links={links} />}
        {children}
      </div>
    </div>
  );
}

export default ToolPage;
