import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

type StarRowProps = {
  count: number;
  max?: number;
  color: string;
  size?: number;
};

export function StarRow({
  count,
  max = 5,
  color,
  size = 14,
}: StarRowProps) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 2,
        height: size,
        overflow: "hidden",
      }}
    >
      {Array.from({ length: max }, (_, i) => (
        <Ionicons
          key={i}
          name={i < count ? "star" : "star-outline"}
          size={size}
          color={color}
        />
      ))}
    </View>
  );
}
