// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
#pragma once

#include "AltrooInteractiveViewShadowNode.h"
#include "OwnedProgramme.h"
#include <react/renderer/core/ConcreteComponentDescriptor.h>
#ifdef RN_SERIALIZABLE_STATE
#include <react/renderer/core/DynamicPropsUtilities.h>
#endif

namespace facebook::react {

class AltrooMUIInteractiveViewComponentDescriptor final
    : public ConcreteComponentDescriptor<AltrooInteractiveViewShadowNode> {
  using Base = ConcreteComponentDescriptor<AltrooInteractiveViewShadowNode>;

  static void requireDirectionStyles(const folly::dynamic &styles, bool ordinaryRtl) {
    if (!styles.isObject() || styles.size() != 2 || !styles.count("normal") || !styles.count("last"))
      throw std::invalid_argument("Invalid InteractiveView direction styles");
    const auto &normal = styles.at("normal");
    const auto &opposite = styles.at("last");
    altroo::owned_channel::requireStyleMap(normal);
    altroo::owned_channel::requireStyleMap(opposite);
    if (!normal.count("direction") || normal.at("direction") != (ordinaryRtl ? "rtl" : "ltr") ||
        !opposite.count("direction") || opposite.at("direction") != (ordinaryRtl ? "ltr" : "rtl") ||
        normal.size() != opposite.size())
      throw std::invalid_argument("InteractiveView direction styles require two complete edge maps");
    for (const auto &item : normal.items()) {
      if (!opposite.count(item.first))
        throw std::invalid_argument("InteractiveView direction styles require matching edge keys");
      for (const auto *value : {&item.second, &opposite.at(item.first)})
        if (!value->isNull() && !(value->isString() && value->getString().size() <= 4096) &&
            !(value->isNumber() && std::isfinite(value->asDouble())))
          throw std::invalid_argument("Invalid InteractiveView direction style value");
    }
  }

  Props::Shared convertDirection(const PropsParserContext &context, const Props::Shared &source,
                                const folly::dynamic &style) const {
    auto payload = style;
#ifdef RN_SERIALIZABLE_STATE
    // Preserve the ordinary React diff when the Android raw path replaces,
    // rather than accumulates, props. Each direction includes explicit clears.
    if (!ReactNativeFeatureFlags::enableAccumulatedUpdatesInRawPropsAndroid() && source->rawProps.isObject())
      payload = mergeDynamicProps(source->rawProps, payload, NullValueStrategy::Override);
#endif
    auto selected = Base::cloneProps(context, source, RawProps(std::move(payload)));
    selected->seal();
    return selected;
  }

 public:
  using Base::Base;

  Props::Shared cloneProps(const PropsParserContext &context, const Props::Shared &source,
                           RawProps raw) const override {
    auto baseline = source;
#ifdef RN_SERIALIZABLE_STATE
    const folly::dynamic *ordinaryEdges = nullptr;
#endif
    if (source) {
      const auto &props = static_cast<const AltrooMUIInteractiveViewProps &>(*source);
      if (!props.muiDirectionOwner.empty()) {
        const auto ordinary = props.muiDirectionFallbackRtl ? yoga::Direction::RTL : yoga::Direction::LTR;
        if (props.yogaStyle.direction() != ordinary) {
          // React sends changes relative to its own render, which may omit
          // every direction key when only other props changed.
          if (!props.muiDirectionStyles.isNull()) {
            requireDirectionStyles(props.muiDirectionStyles, props.muiDirectionFallbackRtl);
            const auto &edges = props.muiDirectionStyles.at("normal");
            baseline = convertDirection(context, source, edges);
#ifdef RN_SERIALIZABLE_STATE
            ordinaryEdges = &edges;
#endif
          } else {
            auto restored = std::make_shared<AltrooMUIInteractiveViewProps>(props);
            restored->yogaStyle.setDirection(ordinary);
            restored->seal();
            baseline = std::move(restored);
          }
        }
      }
    }
    auto updated = Base::cloneProps(context, baseline, std::move(raw));
#ifdef RN_SERIALIZABLE_STATE
    if (ordinaryEdges && !ReactNativeFeatureFlags::enableAccumulatedUpdatesInRawPropsAndroid()) {
      // Raw-only Android mounting receives just this update's carrier. Keep
      // the ordinary edge restores even when React removed the direction
      // binding. The incoming React declarations must still win on overlap.
      const auto &next = static_cast<const AltrooMUIInteractiveViewProps &>(*updated);
      auto restored = std::make_shared<AltrooMUIInteractiveViewProps>(next);
      restored->rawProps = mergeDynamicProps(*ordinaryEdges, next.rawProps, NullValueStrategy::Override);
      return restored;
    }
#endif
    return updated;
  }

 protected:
  void adopt(ShadowNode &shadowNode) const override {
    Base::adopt(shadowNode);
    auto &host = static_cast<AltrooInteractiveViewShadowNode &>(shadowNode);
    const auto &props = host.getConcreteProps();
    if (host.hasPreparedDirections() || props.muiDirectionOwner.empty() || props.muiDirectionOwner.size() > 256)
      return;
    // React created or updated these props. Native selection only ever
    // clones with an already-prepared pointer that the shadow node retains.
    const auto &source = host.getProps();
    if (!props.muiDirectionStyles.isNull()) {
      requireDirectionStyles(props.muiDirectionStyles, props.muiDirectionFallbackRtl);
      PropsParserContext context(host.getSurfaceId(), *contextContainer_);
      auto ordinary = convertDirection(context, source, props.muiDirectionStyles.at("normal"));
      auto opposite = convertDirection(context, source, props.muiDirectionStyles.at("last"));
      host.retainDirections(std::move(ordinary), std::move(opposite));
    } else {
      auto opposite = std::make_shared<AltrooMUIInteractiveViewProps>(props);
      opposite->yogaStyle.setDirection(props.muiDirectionFallbackRtl ? yoga::Direction::LTR : yoga::Direction::RTL);
      opposite->seal();
      host.retainDirections(source, std::move(opposite));
    }
  }
};

} // namespace facebook::react
