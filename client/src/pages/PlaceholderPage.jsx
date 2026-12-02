import React from 'react';
import { IconClock } from '../components/Icons';

export default function PlaceholderPage({ title, description, moduleName }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center max-w-2xl mx-auto mt-8 shadow-xs animate-in fade-in">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
        <IconClock className="w-8 h-8" />
      </div>
      <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
        Module en préparation
      </span>
      <h2 className="text-xl font-bold text-slate-800 mt-4">{title}</h2>
      <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
        {description ||
          `Le module « ${moduleName} » fait partie des prochaines étapes de développement. Il sera déployé lors du prochain sprint.`}
      </p>

      <div className="mt-8 p-4 bg-slate-50 border border-slate-200/60 rounded-xl text-xs text-slate-600 text-left">
        <p className="font-semibold text-slate-700">📌 Périmètre prévu :</p>
        <p className="mt-1 text-slate-500">
          La base de données et les relations du modèle sont déjà préparées pour accueillir ce module sans nécessiter de refonte architecturale.
        </p>
      </div>
    </div>
  );
}
