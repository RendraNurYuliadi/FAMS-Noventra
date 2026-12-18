import famsLogo from '../../../images/fams-logo.png';

export default function AuthBrand() {
    return (
        <div className="flex items-center gap-3">
            <img
                src={famsLogo.src}
                alt="Logo FAMS"
                className="h-12 w-12 shrink-0 object-contain"
            />

            <div>
                <span className="block text-lg leading-tight font-bold tracking-tight text-neutral-900">
                    FAMS<span className="text-primary-500">.</span>
                </span>
                <span className="block text-[9px] font-semibold tracking-[0.14em] text-neutral-400">
                    FACULTY ASSET MANAGEMENT
                </span>
            </div>
        </div>
    );
}
