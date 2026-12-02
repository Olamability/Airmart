import { Redirect, useLocalSearchParams } from "expo-router";

export default function CheckoutSuccessRedirectScreen() {
    const params = useLocalSearchParams<{
        session_id?: string;
        status?: string;
    }>();

    return (
        <Redirect
            href={{
                pathname: "/(main)/checkout",
                params: {
                    session_id: params.session_id,
                    payment_return: params.status || "success",
                },
            }}
        />
    );
}
