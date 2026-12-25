// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
#pragma once

#include <react/renderer/components/AltrooMuiNativeHostSpec/ShadowNodes.h>
#include <memory>
#include <utility>

namespace facebook::react {

// The registered name, events, state and concrete View props are still those
// of the generated InteractiveView. Only the shadow node retains its prepared
// alternatives across native clones.
class AltrooInteractiveViewShadowNode final : public AltrooMUIInteractiveViewShadowNode {
  struct Directions {
    Props::Shared baseline;
    Props::Shared ordinary;
    Props::Shared opposite;
  };

 public:
  using AltrooMUIInteractiveViewShadowNode::AltrooMUIInteractiveViewShadowNode;

  AltrooInteractiveViewShadowNode(const ShadowNode &source, const ShadowNodeFragment &fragment)
      : AltrooMUIInteractiveViewShadowNode(source, fragment) {
    const auto &previous = static_cast<const AltrooInteractiveViewShadowNode &>(source).directions_;
    const auto &props = getProps();
    if (previous && (props == previous->baseline || props == previous->ordinary || props == previous->opposite))
      directions_ = previous;
  }

  bool hasPreparedDirections() const { return !!directions_; }

  void retainDirections(Props::Shared ordinary, Props::Shared opposite) {
    ensureUnsealed();
    directions_ = std::make_shared<const Directions>(Directions{getProps(), std::move(ordinary), std::move(opposite)});
  }

  const Props::Shared &propsForDirection(bool rtl) const {
    const auto &current = getProps();
    if (!directions_) return current;
    if (rtl != getConcreteProps().muiDirectionFallbackRtl) return directions_->opposite;
    // An untouched ordinary node already has these styles. A retained
    // alternate must replay the ordinary edges, including native resets.
    return current == directions_->baseline ? current : directions_->ordinary;
  }

 private:
  std::shared_ptr<const Directions> directions_;
};

} // namespace facebook::react
