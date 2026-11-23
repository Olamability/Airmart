import { Text, View } from 'react-native';

export default function ExploreScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-[#F6F6F6] p-6">
      <Text className="text-[32px] font-bold text-[#063C28]">Explore</Text>
      <Text className="mt-2 text-center text-base text-[#52525B]">
        Discover products, services, food, groceries and more.
      </Text>
    </View>
  );
}
