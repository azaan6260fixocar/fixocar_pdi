import { Fuel, Settings2, Zap } from 'lucide-react';
import {
  PowertrainType,
  VehicleIntakeData,
  VinOdometerPhoto,
} from '../types/pdi';
import { VinPhotoCard } from './VinPhotoCard';

interface VehicleIntakeSectionProps {
  vehicle: VehicleIntakeData;
  vinPhoto: VinOdometerPhoto | null;
  completedCount: number;
  totalCount: number;
  onFieldChange: <K extends keyof VehicleIntakeData>(
    field: K,
    value: VehicleIntakeData[K]
  ) => void;
  onAttachPhoto: (photo: VinOdometerPhoto) => void;
  onRemovePhoto: () => void;
}

const POWERTRAIN_OPTIONS: Array<{
  value: PowertrainType;
  label: string;
  caption: string;
}> = [
  { value: 'ICE', label: 'ICE', caption: 'Petrol / Diesel' },
  { value: 'AMT', label: 'AMT', caption: 'Automated Manual' },
  { value: 'EV', label: 'EV', caption: 'High-Voltage Electric' },
];

const inputClassName =
  'w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-600/15';

const labelClassName = 'block text-xs font-medium text-slate-700 mb-1.5';

export function VehicleIntakeSection({
  vehicle,
  vinPhoto,
  completedCount,
  totalCount,
  onFieldChange,
  onAttachPhoto,
  onRemovePhoto,
}: VehicleIntakeSectionProps) {
  const vinLength = vehicle.vinNumber.trim().length;

  return (
    <section
      id="section-vehicle-intake"
      aria-labelledby="vehicle-intake-heading"
      className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 lg:p-7"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-slate-200">
        <div>
          <h2
            id="vehicle-intake-heading"
            className="text-lg font-semibold tracking-tight text-slate-900"
          >
            01. Vehicle &amp; Customer Intake
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Capture customer contact details, stockyard location, chassis VIN, and powertrain configuration.
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
          {completedCount}/{totalCount} required fields
        </div>
      </div>

      {/* Customer & Location Group */}
      <div className="py-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
            Linked PDI ID &amp; Customer Identity
          </h3>
          {(vehicle.pdiId || vehicle.customerId) && (
            <div className="text-xs font-mono tabular-nums text-slate-600 flex flex-wrap items-center gap-2">
              {vehicle.pdiId && (
                <span>
                  PDI: <strong className="text-slate-900">{vehicle.pdiId}</strong>
                </span>
              )}
              {vehicle.pdiId && vehicle.customerId && (
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
              )}
              {vehicle.customerId && (
                <span>
                  Customer:{' '}
                  <strong className="text-slate-900">{vehicle.customerId}</strong>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pdi-customer-name" className={labelClassName}>
              Customer Name <span className="text-red-600">*</span>
            </label>
            <input
              id="pdi-customer-name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Rohan Deshmukh"
              value={vehicle.customerName}
              onChange={(e) => onFieldChange('customerName', e.target.value)}
              className={inputClassName}
            />
          </div>

          <div>
            <label htmlFor="pdi-whatsapp" className={labelClassName}>
              Phone / WhatsApp Number <span className="text-red-600">*</span>
            </label>
            <input
              id="pdi-whatsapp"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+91 98204 51732"
              value={vehicle.whatsappNumber}
              onChange={(e) => onFieldChange('whatsappNumber', e.target.value)}
              className={`${inputClassName} font-mono tabular-nums`}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="pdi-customer-email" className={labelClassName}>
              Customer Email ID <span className="text-red-600">*</span>
            </label>
            <input
              id="pdi-customer-email"
              type="email"
              autoComplete="email"
              placeholder="e.g. rohan.deshmukh@example.com"
              value={vehicle.customerEmail}
              onChange={(e) => onFieldChange('customerEmail', e.target.value)}
              className={inputClassName}
            />
          </div>
        </div>

        <div>
          <label htmlFor="pdi-location" className={labelClassName}>
            Inspection Location / Dealership <span className="text-red-600">*</span>
          </label>
          <input
            id="pdi-location"
            type="text"
            placeholder="e.g. Apex Volkswagen Delivery Bay — Bengaluru"
            value={vehicle.inspectionLocation}
            onChange={(e) => onFieldChange('inspectionLocation', e.target.value)}
            className={inputClassName}
          />
        </div>
      </div>

      {/* Vehicle Specifications Group */}
      <div className="py-6 border-t border-slate-200 space-y-4">
        <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
          Vehicle Specification &amp; Chassis Identity
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pdi-make" className={labelClassName}>
              Make <span className="text-red-600">*</span>
            </label>
            <input
              id="pdi-make"
              type="text"
              placeholder="e.g. Volkswagen, BMW, Tata"
              value={vehicle.make}
              onChange={(e) => onFieldChange('make', e.target.value)}
              className={inputClassName}
            />
          </div>

          <div>
            <label htmlFor="pdi-model" className={labelClassName}>
              Model <span className="text-red-600">*</span>
            </label>
            <input
              id="pdi-model"
              type="text"
              placeholder="e.g. ID.4, X3, Nexon"
              value={vehicle.model}
              onChange={(e) => onFieldChange('model', e.target.value)}
              className={inputClassName}
            />
          </div>

          <div>
            <label htmlFor="pdi-variant" className={labelClassName}>
              Variant <span className="text-red-600">*</span>
            </label>
            <input
              id="pdi-variant"
              type="text"
              placeholder="e.g. Pro Performance 77 kWh"
              value={vehicle.variant}
              onChange={(e) => onFieldChange('variant', e.target.value)}
              className={inputClassName}
            />
          </div>

          <div>
            <label htmlFor="pdi-color" className={labelClassName}>
              Exterior Color <span className="text-red-600">*</span>
            </label>
            <input
              id="pdi-color"
              type="text"
              placeholder="e.g. Glacier White Metallic"
              value={vehicle.color}
              onChange={(e) => onFieldChange('color', e.target.value)}
              className={inputClassName}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-4">
            <label htmlFor="pdi-odometer" className={labelClassName}>
              Odometer (km) <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <input
                id="pdi-odometer"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                placeholder="14"
                value={vehicle.odometerKm}
                onChange={(e) => onFieldChange('odometerKm', e.target.value)}
                className={`${inputClassName} pr-11 font-mono tabular-nums`}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                km
              </span>
            </div>
          </div>

          <div className="sm:col-span-8">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="pdi-vin" className="text-xs font-medium text-slate-700">
                VIN / Chassis Number <span className="text-red-600">*</span>
              </label>
              <span
                className={`text-[11px] font-mono tabular-nums ${
                  vinLength === 17
                    ? 'text-emerald-700'
                    : vinLength > 0 && vinLength < 6
                      ? 'text-amber-700'
                      : 'text-slate-400'
                }`}
              >
                {vinLength}/17 chars
              </span>
            </div>
            <input
              id="pdi-vin"
              type="text"
              maxLength={20}
              spellCheck={false}
              autoCapitalize="characters"
              placeholder="e.g. WVGZZZE23NK401234"
              value={vehicle.vinNumber}
              onChange={(e) =>
                onFieldChange('vinNumber', e.target.value.toUpperCase().replace(/\s+/g, ''))
              }
              className={`${inputClassName} font-mono tracking-wider uppercase`}
            />
          </div>
        </div>

        {/* PDI Type Segmented Control */}
        <div className="pt-2">
          <span id="pdi-type-label" className={labelClassName}>
            Inspection Type <span className="text-red-600">*</span>
          </span>
          <div
            role="radiogroup"
            aria-labelledby="pdi-type-label"
            className="grid grid-cols-2 gap-3 p-1.5 rounded-xl bg-slate-100 border border-slate-200/80"
          >
            {[
              {
                value: 'new_car' as const,
                label: 'New Car PDI',
                caption: 'Strict zero-tolerance (>90 score required to recommend)',
              },
              {
                value: 'used_car' as const,
                label: 'Used Car PDI',
                caption: 'Condition standards (>70 good to go, <50 poor car)',
              },
            ].map((option) => {
              const isSelected = (vehicle.pdiType || 'new_car') === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onFieldChange('pdiType', option.value)}
                  className={`min-h-[52px] px-3.5 py-2.5 rounded-lg text-left transition-all flex flex-col justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 font-normal'
                  }`}
                >
                  <span className="block text-sm leading-tight">
                    {option.label}
                  </span>
                  <span className="block text-[11px] text-slate-500 font-normal truncate mt-0.5">
                    {option.caption}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Powertrain Segmented Control */}
        <div className="pt-4">
          <span id="powertrain-label" className={labelClassName}>
            Powertrain Configuration <span className="text-red-600">*</span>
          </span>
          <div
            role="radiogroup"
            aria-labelledby="powertrain-label"
            className="grid grid-cols-3 gap-2 p-1.5 rounded-xl bg-slate-100 border border-slate-200/80"
          >
            {POWERTRAIN_OPTIONS.map((option) => {
              const isSelected = vehicle.powertrain === option.value;
              const Icon =
                option.value === 'EV'
                  ? Zap
                  : option.value === 'AMT'
                    ? Settings2
                    : Fuel;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onFieldChange('powertrain', option.value)}
                  className={`min-h-[52px] px-3 py-2 rounded-lg text-left transition-all flex items-center gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? option.value === 'EV'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-blue-50 text-blue-700'
                        : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-tight whitespace-nowrap">
                      {option.label}
                    </span>
                    <span className="block text-[11px] text-slate-500 truncate mt-0.5">
                      {option.caption}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* VIN / Odometer Photo Capture Card */}
      <VinPhotoCard
        photo={vinPhoto}
        powertrain={vehicle.powertrain}
        vinNumber={vehicle.vinNumber}
        odometerKm={vehicle.odometerKm}
        onAttachPhoto={onAttachPhoto}
        onRemovePhoto={onRemovePhoto}
      />
    </section>
  );
}
