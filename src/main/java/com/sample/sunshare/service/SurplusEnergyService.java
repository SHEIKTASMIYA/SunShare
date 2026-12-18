
package com.sample.sunshare.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.SurplusEnergyDAO;
import com.sample.sunshare.model.SurplusEnergy;

@Service
public class SurplusEnergyService {

    @Autowired
    private SurplusEnergyDAO surplusEnergyDAO;

    public List<SurplusEnergy> getAllSurplus() {
        return surplusEnergyDAO.getAllSurplus();
    }

    public SurplusEnergy getSurplusByUser(long userId) {
        return surplusEnergyDAO.getSurplusByUser(userId);
    }
}
