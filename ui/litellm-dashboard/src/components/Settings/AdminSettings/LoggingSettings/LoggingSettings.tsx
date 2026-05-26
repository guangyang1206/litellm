"use client";

import {
  ConfigType,
  GeneralSettingsFieldName,
  useDeleteProxyConfigField,
  useProxyConfig,
} from "@/app/(dashboard)/hooks/proxyConfig/useProxyConfig";
import {
  StoreRequestInSpendLogsParams,
  useStoreRequestInSpendLogs,
} from "@/app/(dashboard)/hooks/storeRequestInSpendLogs/useStoreRequestInSpendLogs";
import NotificationsManager from "@/components/molecules/notifications_manager";
import { parseErrorMessage } from "@/components/shared/errorUtils";
import { ClockCircleOutlined } from "@ant-design/icons";
import { Button, Card, Form, Input, Skeleton, Space, Switch, Typography } from "antd";
import React, { useMemo } from "react";
import useAuthorized from "@/app/(dashboard)/hooks/useAuthorized";
import { isAdminRole } from "@/utils/roles";

const LoggingSettings: React.FC = () => {
  const [form] = Form.useForm();
  const { mutate, isPending } = useStoreRequestInSpendLogs();
  const { mutate: deleteField, isPending: isDeletingField } = useDeleteProxyConfigField();
  const { data: proxyConfigData, isLoading: isLoadingConfig } = useProxyConfig(ConfigType.GENERAL_SETTINGS);
  const { userRole } = useAuthorized();
  const isAdmin = isAdminRole(userRole || "");
  const storePromptsValue = Form.useWatch("store_prompts_in_spend_logs", form);

  const initialValues = useMemo(() => {
    if (!proxyConfigData) {
      return {
        store_prompts_in_spend_logs: false,
        maximum_spend_logs_retention_period: undefined,
      };
    }

    const storePromptsField = proxyConfigData.find((field) => field.field_name === "store_prompts_in_spend_logs");
    const retentionPeriodField = proxyConfigData.find(
      (field) => field.field_name === "maximum_spend_logs_retention_period",
    );

    return {
      store_prompts_in_spend_logs: storePromptsField?.field_value ?? false,
      maximum_spend_logs_retention_period: retentionPeriodField?.field_value ?? undefined,
    };
  }, [proxyConfigData]);

  const handleFormSubmit = (formValues: Record<string, any>) => {
    const params: StoreRequestInSpendLogsParams = {
      store_prompts_in_spend_logs: formValues.store_prompts_in_spend_logs,
      ...(formValues.maximum_spend_logs_retention_period && {
        maximum_spend_logs_retention_period: formValues.maximum_spend_logs_retention_period,
      }),
    };

    mutate(params, {
      onSuccess: () => {
        NotificationsManager.success({
          message: "Logging settings updated successfully",
          duration: 3,
        });
      },
      onError: (error) => {
        NotificationsManager.error({
          message: parseErrorMessage(error),
          duration: 5,
        });
      },
    });
  };

  const handleDisableStorePrompts = () => {
    deleteField(
      { field_name: "store_prompts_in_spend_logs" as GeneralSettingsFieldName },
      {
        onSuccess: () => {
          form.setFieldValue("store_prompts_in_spend_logs", false);
          NotificationsManager.success({
            message: "Store prompts setting disabled",
            duration: 3,
          });
        },
        onError: (error) => {
          NotificationsManager.error({
            message: parseErrorMessage(error),
            duration: 5,
          });
        },
      },
    );
  };

  if (isLoadingConfig) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 4 }} />
      </Card>
    );
  }

  return (
    <Card>
      <Typography.Title level={4} style={{ marginTop: 0 }}>
        Logging Settings
      </Typography.Title>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleFormSubmit}
        initialValues={initialValues}
      >
        {/* Store Prompts in Spend Logs */}
        <Form.Item
          label="Store Prompts in Spend Logs"
          name="store_prompts_in_spend_logs"
          tooltip={
            proxyConfigData?.find((f) => f.field_name === "store_prompts_in_spend_logs")?.field_description ||
            "When enabled, prompts will be stored in spend logs for tracking and analysis purposes."
          }
          valuePropName="checked"
          hidden={!isAdmin}
        >
          {isLoadingConfig ? (
            <Skeleton.Input active block />
          ) : (
            <Switch
              checked={storePromptsValue ?? false}
              onChange={(checked) => form.setFieldValue("store_prompts_in_spend_logs", checked)}
            />
          )}
        </Form.Item>

        {storePromptsValue && isAdmin && (
          <Form.Item
            label="Maximum Spend Logs Retention Period (days)"
            name="maximum_spend_logs_retention_period"
            tooltip="Set the maximum number of days to retain spend logs. Leave empty for unlimited retention."
          >
            <Space direction="vertical" size="small" style={{ width: "100%" }}>
              <Input
                placeholder="e.g. 30"
                type="number"
                min={1}
                style={{ width: 200 }}
              />
              {initialValues.maximum_spend_logs_retention_period && (
                <Button
                  danger
                  loading={isDeletingField}
                  onClick={handleDisableStorePrompts}
                  size="small"
                >
                  Reset to default (unlimited)
                </Button>
              )}
            </Space>
          </Form.Item>
        )}

        {/* Save Button */}
        {isAdmin && (
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={isPending}>
              Save Logging Settings
            </Button>
          </Form.Item>
        )}
      </Form>
    </Card>
  );
};

export default LoggingSettings;
