import { MERCHANT_TYPES, type MerchantType, merchantTypeLabel } from "@/lib/merchant-types";
import { input, labelUpper } from "@/lib/ui-classes";

export function MerchantTypeSelect(props: {
  name?: string;
  required?: boolean;
  defaultValue?: MerchantType;
}) {
  const { name = "merchantType", required = true, defaultValue = "BARBER" } = props;

  return (
    <label>
      <span className={labelUpper}>Merchant type</span>
      <select name={name} required={required} defaultValue={defaultValue} className={input}>
        {MERCHANT_TYPES.map((type) => (
          <option key={type} value={type}>
            {merchantTypeLabel(type)}
          </option>
        ))}
      </select>
    </label>
  );
}
