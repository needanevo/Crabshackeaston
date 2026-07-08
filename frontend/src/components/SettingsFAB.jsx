import { Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";

/**
 * Fixed Settings & Inventory button, lower-right corner on all touch screens.
 */
export const SettingsFAB = ({ testId = "settings-fab" }) => {
  const navigate = useNavigate();
  return (
    <button
      data-testid={testId}
      onClick={() => navigate("/admin")}
      className="fixed bottom-6 right-6 h-20 w-20 rounded-full bg-shack-navy text-white
                 border-4 border-shack-espresso shadow-brutal
                 flex items-center justify-center z-50
                 active:translate-x-1 active:translate-y-1 active:shadow-none
                 transition-transform duration-75"
      aria-label="Settings and Inventory"
    >
      <Settings size={34} strokeWidth={2.5} />
    </button>
  );
};

export default SettingsFAB;
