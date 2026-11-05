package com.estantegil.api.circulation;

import com.estantegil.api.config.AppProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Regras de empréstimo vigentes, para a interface mostrar os mesmos números do servidor. */
@RestController
@RequestMapping("/api/policy")
public class PolicyController {
    public record PolicyDto(int maxActive, int loanDays, int holdHours) {}

    private final AppProperties.Policy policy;

    PolicyController(AppProperties properties) {
        this.policy = properties.policy();
    }

    @GetMapping
    PolicyDto get() {
        return new PolicyDto(policy.maxActive(), policy.loanDays(), policy.holdHours());
    }
}
